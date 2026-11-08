package br.com.nolvya.mobile;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

public class MainActivity extends Activity {
    private static final String HOME = "https://nolvya.com.br/";
    private WebView web;
    private ProgressBar progress;
    private int ink = Color.rgb(235, 239, 255);
    private int muted = Color.rgb(158, 169, 195);
    private int accent = Color.rgb(138, 104, 255);

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(12, 14, 27));
        getWindow().setNavigationBarColor(Color.rgb(12, 14, 27));
        getWindow().getDecorView().setSystemUiVisibility(0);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(12, 14, 27));

        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(18), dp(10), dp(14), dp(10));
        header.setBackgroundColor(Color.rgb(17, 20, 37));
        TextView logo = new TextView(this);
        logo.setText("✦");
        logo.setTextColor(accent);
        logo.setTextSize(25);
        logo.setTypeface(null, Typeface.BOLD);
        header.addView(logo, new LinearLayout.LayoutParams(dp(34), dp(42)));
        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        TextView title = new TextView(this);
        title.setText("NOLVYA ONE");
        title.setTextColor(ink);
        title.setTextSize(14);
        title.setTypeface(null, Typeface.BOLD);
        TextView subtitle = new TextView(this);
        subtitle.setText("Seu espaço, em qualquer lugar");
        subtitle.setTextColor(muted);
        subtitle.setTextSize(11);
        titles.addView(title);
        titles.addView(subtitle);
        header.addView(titles, new LinearLayout.LayoutParams(0, -2, 1));
        Button refresh = new Button(this);
        refresh.setText("⟳");
        refresh.setTextSize(22);
        refresh.setTextColor(ink);
        refresh.setBackgroundColor(Color.TRANSPARENT);
        refresh.setOnClickListener(v -> web.reload());
        header.addView(refresh, new LinearLayout.LayoutParams(dp(48), dp(44)));
        root.addView(header);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(accent));
        progress.setVisibility(View.GONE);
        root.addView(progress, new LinearLayout.LayoutParams(-1, dp(2)));

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(12, 14, 27));
        web.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        web.setVerticalScrollBarEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !("https".equals(request.getUrl().getScheme()));
            }
            @Override public void onPageFinished(WebView view, String url) {
                String fix = "(function(){"
                    + "var m=document.querySelector('meta[name=viewport]');"
                    + "if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m);}"
                    + "m.content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';"
                    + "var s=document.getElementById('nolvya-android-touch-fix');"
                    + "if(!s){s=document.createElement('style');s.id='nolvya-android-touch-fix';"
                    + "s.textContent='html,body{min-height:100%;height:auto!important;overflow-y:auto!important;overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y pinch-zoom;}';document.head.appendChild(s);}"
                    + "})();";
                view.evaluateJavascript(fix, null);
            }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout footer = new LinearLayout(this);
        footer.setGravity(Gravity.CENTER);
        footer.setPadding(dp(8), dp(6), dp(8), dp(6));
        footer.setBackgroundColor(Color.rgb(17, 20, 37));
        footer.addView(navButton("‹", "Voltar", v -> { if (web.canGoBack()) web.goBack(); }));
        footer.addView(navButton("⌂", "Início", v -> web.loadUrl(HOME)));
        footer.addView(navButton("⟳", "Atualizar", v -> web.reload()));
        footer.addView(navButton("⋯", "Menu", v -> web.evaluateJavascript(
            "(function(){var b=document.querySelector('[aria-label*=menu i],button[class*=menu i],[class*=sidebar-toggle]');if(b)b.click();})();", null)));
        root.addView(footer, new LinearLayout.LayoutParams(-1, dp(62)));
        setContentView(root);
        if (state == null) web.loadUrl(HOME); else web.restoreState(state);
    }

    private View navButton(String icon, String label, View.OnClickListener action) {
        LinearLayout item = new LinearLayout(this);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setGravity(Gravity.CENTER);
        TextView glyph = new TextView(this);
        glyph.setText(icon);
        glyph.setTextSize(22);
        glyph.setTextColor(ink);
        TextView caption = new TextView(this);
        caption.setText(label);
        caption.setTextSize(10);
        caption.setTextColor(muted);
        item.addView(glyph);
        item.addView(caption);
        item.setOnClickListener(action);
        footerWeight(item);
        return item;
    }

    private void footerWeight(View view) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -1, 1);
        view.setLayoutParams(p);
    }

    private int dp(int value) { return (int)(value * getResources().getDisplayMetrics().density + 0.5f); }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        if (web != null) web.saveState(out);
        super.onSaveInstanceState(out);
    }
}
