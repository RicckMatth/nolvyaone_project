<?php
declare(strict_types=1);
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/GoogleOAuth.php';

$_ENV['APP_ENV'] = 'testing';
$_ENV['APP_URL'] = 'https://nolvyaone.com.br';
$_ENV['GOOGLE_OAUTH_ENABLED'] = 'true';
$_ENV['GOOGLE_CLIENT_ID'] = '12345-test.apps.googleusercontent.com';
$_ENV['GOOGLE_CLIENT_SECRET'] = 'test-only-not-a-real-client-secret';

function b64url(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}
function tassert(bool $ok, string $message): void {
    if (!$ok) throw new RuntimeException('FAIL: ' . $message);
    echo "PASS: {$message}\n";
}

if (!extension_loaded('curl') || !extension_loaded('openssl')) {
    throw new RuntimeException('OAuth unit tests require curl and openssl extensions.');
}
tassert(GoogleOAuth::configured(), 'OAuth config can be enabled with valid HTTPS origin and credentials');
tassert(GoogleOAuth::redirectUri() === 'https://nolvyaone.com.br/auth/google-callback.php', 'Redirect URI is fixed to first-party HTTPS callback');

$_SESSION = [];
$url = GoogleOAuth::authorizationUrl();
$query = [];
parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
tassert(str_starts_with($url, 'https://accounts.google.com/o/oauth2/v2/auth?')
    && isset($query['state'], $query['nonce'], $query['code_challenge'])
    && ($query['code_challenge_method'] ?? null) === 'S256'
    && strlen((string)$query['state']) === 64
    && ($query['redirect_uri'] ?? null) === GoogleOAuth::redirectUri(),
    'Authorization flow includes CSRF state, nonce and PKCE S256');

$key = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_RSA, 'private_key_bits' => 2048]);
if (!$key) throw new RuntimeException('Unable to create ephemeral test RSA key.');
$details = openssl_pkey_get_details($key);
if (!is_array($details) || !is_array($details['rsa'] ?? null)) throw new RuntimeException('Missing RSA public key.');
$keys = ['keys' => [[
    'kty' => 'RSA', 'kid' => 'test-key-1', 'alg' => 'RS256',
    'n' => b64url($details['rsa']['n']),
    'e' => b64url($details['rsa']['e']),
]]];
$nonce = str_repeat('b', 64);
$baseClaims = [
    'iss' => 'https://accounts.google.com',
    'aud' => $_ENV['GOOGLE_CLIENT_ID'],
    'exp' => time() + 180,
    'iat' => time(),
    'nonce' => $nonce,
    'sub' => '12345678901234567890',
    'email_verified' => true,
    'email' => 'test.user@gmail.com',
    'name' => 'Pessoa Teste',
];
function signGoogleToken(array $claims, $key, string $alg = 'RS256'): string {
    $header = b64url(json_encode(['typ' => 'JWT', 'alg' => $alg, 'kid' => 'test-key-1'], JSON_THROW_ON_ERROR));
    $body = b64url(json_encode($claims, JSON_THROW_ON_ERROR));
    $message = $header . '.' . $body;
    if (!openssl_sign($message, $signature, $key, OPENSSL_ALGO_SHA256)) throw new RuntimeException('RSA signing error.');
    return $message . '.' . b64url($signature);
}
$token = signGoogleToken($baseClaims, $key);
$identity = GoogleOAuth::verifyIdToken($token, $nonce, $keys);
tassert(($identity['email'] ?? null) === 'test.user@gmail.com', 'Valid signed Google identity succeeds');

$invalid = [
    ['nonce mismatch', $baseClaims, str_repeat('c', 64), 'RS256'],
    ['wrong audience', $baseClaims + [], $nonce, 'RS256'],
    ['expired JWT', array_replace($baseClaims, ['exp' => time() - 10]), $nonce, 'RS256'],
    ['unverified address', array_replace($baseClaims, ['email_verified' => false]), $nonce, 'RS256'],
    ['non Gmail address', array_replace($baseClaims, ['email' => 'user@external.example']), $nonce, 'RS256'],
    ['wrong algorithm', $baseClaims, $nonce, 'none'],
];
$invalid[1][1]['aud'] = 'another-app.apps.googleusercontent.com';
foreach ($invalid as [$description, $claims, $checkNonce, $algorithm]) {
    try {
        GoogleOAuth::verifyIdToken(signGoogleToken($claims, $key, $algorithm), $checkNonce, $keys);
        throw new RuntimeException('FAIL: accepted ' . $description);
    } catch (InvalidArgumentException $expected) {
        tassert(true, 'Reject ' . $description);
    }
}
$changed = explode('.', $token);
$changed[1] = b64url(json_encode(array_replace($baseClaims, ['name'=>'Forged']), JSON_THROW_ON_ERROR));
try {
    GoogleOAuth::verifyIdToken(implode('.', $changed), $nonce, $keys);
    throw new RuntimeException('FAIL: tampered JWT signature was accepted');
} catch (InvalidArgumentException $expected) {
    tassert(true, 'Reject tampered JWT signature');
}
$_ENV['GOOGLE_OAUTH_ENABLED'] = 'false';
tassert(!GoogleOAuth::configured(), 'OAuth disabled by default without feature flag');
echo "Google OAuth signature and claim checks passed.\n";
