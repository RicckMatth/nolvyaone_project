<?php
declare(strict_types=1);

/**
 * Google OpenID Connect code flow, PKCE and signed ID-token verification.
 * No user-provided redirect URL, no OAuth tokens stored in the database.
 * Login is limited to existing Nolvya users with verified Google Gmail identity.
 */
final class GoogleOAuth
{
    private const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';
    private const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

    public static function configured(): bool
    {
        $id = (string) Env::get('GOOGLE_CLIENT_ID', '');
        $secret = (string) Env::get('GOOGLE_CLIENT_SECRET', '');
        $url = (string) Env::get('APP_URL', '');
        return Env::bool('GOOGLE_OAUTH_ENABLED', false)
            && preg_match('/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/', $id) === 1
            && strlen($secret) >= 12
            && self::validOrigin($url)
            && extension_loaded('curl')
            && extension_loaded('openssl');
    }

    private static function validOrigin(string $url): bool
    {
        $parts = parse_url($url);
        if (!is_array($parts) || ($parts['scheme'] ?? '') !== 'https'
            || !isset($parts['host']) || isset($parts['user']) || isset($parts['pass'])
            || isset($parts['query']) || isset($parts['fragment'])
            || isset($parts['port']) || ($parts['path'] ?? '') !== '') {
            return false;
        }
        return filter_var($parts['host'], FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) !== false
            && str_contains($parts['host'], '.');
    }

    public static function redirectUri(): string
    {
        if (!self::configured()) throw new RuntimeException('Google OAuth is not configured.');
        return (string) Env::get('APP_URL') . '/auth/google-callback.php';
    }

    public static function authorizationUrl(): string
    {
        if (!self::configured()) throw new RuntimeException('Google OAuth is not configured.');
        $state = bin2hex(random_bytes(32));
        $nonce = bin2hex(random_bytes(32));
        $verifier = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $_SESSION['google_oauth_pending'] = [
            'state' => $state,
            'nonce' => $nonce,
            'verifier' => $verifier,
            'started' => time(),
        ];
        return self::AUTHORIZE_URL . '?' . http_build_query([
            'client_id' => Env::get('GOOGLE_CLIENT_ID'),
            'redirect_uri' => self::redirectUri(),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'nonce' => $nonce,
            'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
            'code_challenge_method' => 'S256',
            'prompt' => 'select_account',
        ], '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * Consumes session state exactly once and verifies the Google-signed ID token.
     * @return array{email:string,sub:string,name:string}
     */
    public static function complete(string $code, string $state): array
    {
        $pending = $_SESSION['google_oauth_pending'] ?? null;
        unset($_SESSION['google_oauth_pending']);
        if (!self::configured() || !is_array($pending)
            || !is_string($pending['state'] ?? null)
            || !is_string($pending['nonce'] ?? null)
            || !is_string($pending['verifier'] ?? null)
            || !is_int($pending['started'] ?? null)
            || $pending['started'] < time() - 300
            || $pending['started'] > time() + 30
            || strlen($state) !== 64
            || !hash_equals($pending['state'], $state)
            || !preg_match('/^[A-Za-z0-9_-]{43,128}$/', $pending['verifier'])
            || strlen($code) < 5 || strlen($code) > 4096) {
            throw new InvalidArgumentException('OAuth state invalid or expired.');
        }

        $response = self::jsonRequest(self::TOKEN_URL, [
            'code' => $code,
            'client_id' => Env::get('GOOGLE_CLIENT_ID'),
            'client_secret' => Env::get('GOOGLE_CLIENT_SECRET'),
            'redirect_uri' => self::redirectUri(),
            'code_verifier' => $pending['verifier'],
            'grant_type' => 'authorization_code',
        ]);
        if (!is_string($response['id_token'] ?? null)) {
            throw new RuntimeException('Missing Google ID token.');
        }
        return self::verifyIdToken($response['id_token'], $pending['nonce']);
    }

    public static function verifyIdToken(string $jwt, string $nonce, ?array $jwks = null): array
    {
        if (!self::configured() || strlen($jwt) > 16000) {
            throw new InvalidArgumentException('Google identity verification unavailable.');
        }
        $parts = explode('.', $jwt);
        if (count($parts) !== 3) throw new InvalidArgumentException('Invalid ID token format.');

        $header = json_decode(self::decodeBase64Url($parts[0]), true, 16, JSON_THROW_ON_ERROR);
        $claims = json_decode(self::decodeBase64Url($parts[1]), true, 24, JSON_THROW_ON_ERROR);
        $signature = self::decodeBase64Url($parts[2]);
        if (!is_array($header) || !is_array($claims)
            || ($header['alg'] ?? null) !== 'RS256'
            || !is_string($header['kid'] ?? null)
            || strlen($header['kid']) > 256) {
            throw new InvalidArgumentException('Unsupported Google ID token.');
        }

        $jwks ??= self::jsonRequest(self::JWKS_URL);
        $verified = false;
        foreach (($jwks['keys'] ?? []) as $key) {
            if (!is_array($key) || ($key['kid'] ?? null) !== $header['kid']
                || ($key['kty'] ?? null) !== 'RSA'
                || isset($key['alg']) && $key['alg'] !== 'RS256') continue;
            $pem = self::rsaPublicKey($key);
            $verified = openssl_verify($parts[0] . '.' . $parts[1], $signature, $pem, OPENSSL_ALGO_SHA256) === 1;
            break;
        }
        if (!$verified) throw new InvalidArgumentException('Google signature verification failed.');

        $now = time();
        $aud = $claims['aud'] ?? null;
        $clientId = (string) Env::get('GOOGLE_CLIENT_ID');
        if (!in_array($claims['iss'] ?? null, ['https://accounts.google.com', 'accounts.google.com'], true)
            || $aud !== $clientId || (isset($claims['azp']) && $claims['azp'] !== $clientId)
            || !is_int($claims['exp'] ?? null) || $claims['exp'] <= $now
            || !is_int($claims['iat'] ?? null) || $claims['iat'] > $now + 60
            || $claims['iat'] < $now - 86400
            || !is_string($claims['nonce'] ?? null) || !hash_equals($nonce, $claims['nonce'])
            || ($claims['email_verified'] ?? null) !== true
            || !is_string($claims['sub'] ?? null) || !preg_match('/^[0-9]{3,255}$/', $claims['sub'])
            || !is_string($claims['email'] ?? null)
            || strlen($claims['email']) > 190
            || filter_var($claims['email'], FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('Google identity claims invalid.');
        }

        $email = strtolower($claims['email']);
        // Google verifies current email ownership authoritatively for Gmail.
        // Do not auto-link a non-Gmail Google account to an existing password account.
        if (!preg_match('/@(?:gmail|googlemail)\.com$/i', $email)) {
            throw new InvalidArgumentException('Non-Gmail account linking is not enabled.');
        }
        $name = trim((string)($claims['name'] ?? ''));
        return ['email' => $email, 'sub' => $claims['sub'], 'name' => mb_substr($name, 0, 80)];
    }

    private static function jsonRequest(string $url, ?array $post = null): array
    {
        $ch = curl_init($url);
        if ($ch === false) throw new RuntimeException('Unable to initialize HTTPS request.');
        $options = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_HTTPHEADER => [$post === null ? 'Accept: application/json' : 'Content-Type: application/x-www-form-urlencoded'],
        ];
        if ($post !== null) {
            $options[CURLOPT_POST] = true;
            $options[CURLOPT_POSTFIELDS] = http_build_query($post, '', '&', PHP_QUERY_RFC3986);
        }
        curl_setopt_array($ch, $options);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if (!is_string($body) || strlen($body) > 100000 || $status !== 200) {
            throw new RuntimeException('Google OAuth request was unsuccessful.');
        }
        $json = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
        if (!is_array($json)) throw new RuntimeException('Invalid Google OAuth response.');
        return $json;
    }

    private static function decodeBase64Url(string $value): string
    {
        if ($value === '' || preg_match('/[^A-Za-z0-9_-]/', $value)) {
            throw new InvalidArgumentException('Invalid token encoding.');
        }
        $decoded = base64_decode(strtr($value, '-_', '+/') . str_repeat('=', (4 - strlen($value) % 4) % 4), true);
        if ($decoded === false) throw new InvalidArgumentException('Invalid token encoding.');
        return $decoded;
    }

    private static function asn1Length(int $length): string
    {
        if ($length < 128) return chr($length);
        $bytes = '';
        while ($length > 0) { $bytes = chr($length & 255) . $bytes; $length >>= 8; }
        return chr(0x80 | strlen($bytes)) . $bytes;
    }

    private static function asn1Integer(string $bytes): string
    {
        $bytes = ltrim($bytes, "\x00");
        if ($bytes === '') $bytes = "\x00";
        if (ord($bytes[0]) >= 128) $bytes = "\x00" . $bytes;
        return "\x02" . self::asn1Length(strlen($bytes)) . $bytes;
    }

    private static function rsaPublicKey(array $jwk): string
    {
        if (!is_string($jwk['n'] ?? null) || !is_string($jwk['e'] ?? null)) {
            throw new InvalidArgumentException('Invalid Google signing key.');
        }
        $n = self::decodeBase64Url($jwk['n']);
        $e = self::decodeBase64Url($jwk['e']);
        if (strlen($n) < 256 || strlen($n) > 1024 || strlen($e) < 1 || strlen($e) > 8) {
            throw new InvalidArgumentException('Invalid Google RSA key.');
        }
        $inner = self::asn1Integer($n) . self::asn1Integer($e);
        $rsa = "\x30" . self::asn1Length(strlen($inner)) . $inner;
        $algorithm = hex2bin('300d06092a864886f70d0101010500');
        $bitString = "\x03" . self::asn1Length(strlen($rsa) + 1) . "\x00" . $rsa;
        $spki = "\x30" . self::asn1Length(strlen($algorithm . $bitString)) . $algorithm . $bitString;
        return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($spki), 64, "\n") . "-----END PUBLIC KEY-----\n";
    }
}
