<?php
declare(strict_types=1);

final class Security
{
    public static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    }

    public static function bootstrapSession(): void
    {
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.use_trans_sid', '0');

        $https = self::isHttps();
        $secureCookie = Env::bool('SESSION_SECURE_COOKIE', $https);
        if (!Env::isDevelopmentEnvironment()) {
            $secureCookie = true;
        }

        session_name(Env::get('SESSION_NAME', 'nolvya_session') ?: 'nolvya_session');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => $secureCookie,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }

    public static function nonce(): string
    {
        return base64_encode(random_bytes(18));
    }

    public static function sendHeaders(string $nonce): void
    {
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: strict-origin-when-cross-origin');
        header('Permissions-Policy: camera=(), microphone=(self), geolocation=()');
        header('X-Frame-Options: DENY');
        header("Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-{$nonce}'; style-src 'self' 'unsafe-inline' 'nonce-{$nonce}'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
        header('Cross-Origin-Opener-Policy: same-origin');
        header('Cross-Origin-Resource-Policy: same-origin');
        header('X-Permitted-Cross-Domain-Policies: none');
        header('X-Request-ID: ' . self::requestId());
        header('Cache-Control: no-store, private, max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');

        if (self::isHttps() && !Env::isDevelopmentEnvironment()) {
            header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
        }
    }

    public static function clientIp(): string
    {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '0.0.0.0';
    }

    public static function randomPublicId(): string
    {
        return bin2hex(random_bytes(16));
    }

    private static ?string $requestId = null;

    public static function requestId(): string
    {
        if (self::$requestId === null) {
            self::$requestId = bin2hex(random_bytes(8));
        }
        return self::$requestId;
    }

    public static function logException(string $context, Throwable $e): string
    {
        $id = self::requestId();
        error_log(sprintf('[Nolvya][request=%s][%s] %s code=%s in %s:%d', 
            $id, 
            $context, 
            get_class($e), 
            $e->getCode(), 
            $e->getFile(), 
            $e->getLine()
        ));
        return $id;
    }
}
