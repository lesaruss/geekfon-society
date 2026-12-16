package com.lesaruss.geekfon;

import android.graphics.Color;
import android.os.Bundle;
import android.view.Menu;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.LinearLayout;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;
import com.google.android.material.bottomnavigation.BottomNavigationView;

import org.json.JSONArray;

// Native shell around geekfon.ai (2026-12-14). A real bottom navigation bar sits under the
// Capacitor web view: Home, Radio, Artists, You. A tap asks the page to route client side
// (window.__gfTab, set by the web app) and falls back to a normal page load.
// NowPlayingPlugin keeps GeekFon Radio playing in the background (foreground media service).
public class MainActivity extends BridgeActivity {

    private static final String[] PATHS = {"/", "/radio", "/roster", "/you"};
    private static final String[] TITLES = {"Home", "Radio", "Artists", "You"};
    private static final int[] ICONS = {R.drawable.ic_tab_home, R.drawable.ic_tab_radio, R.drawable.ic_tab_artists, R.drawable.ic_tab_you};

    private BottomNavigationView nav;
    private boolean syncing = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NowPlayingPlugin.class);
        super.onCreate(savedInstanceState);
        addBottomNav();
    }

    private void addBottomNav() {
        WebView web = getBridge().getWebView();
        ViewGroup parent = (ViewGroup) web.getParent();
        int index = parent.indexOfChild(web);
        parent.removeView(web);

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setBackgroundColor(Color.BLACK);
        column.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        nav = new BottomNavigationView(new android.view.ContextThemeWrapper(this, com.google.android.material.R.style.Theme_Material3_Dark_NoActionBar));
        nav.setBackgroundColor(Color.BLACK);
        nav.setItemIconTintList(getColorStateList(R.color.tab_tint));
        nav.setItemTextColor(getColorStateList(R.color.tab_tint));
        nav.setLabelVisibilityMode(BottomNavigationView.LABEL_VISIBILITY_LABELED);
        Menu menu = nav.getMenu();
        for (int i = 0; i < PATHS.length; i++) {
            menu.add(Menu.NONE, i, i, TITLES[i]).setIcon(ICONS[i]);
        }
        nav.setOnItemSelectedListener(item -> {
            if (!syncing) go(PATHS[item.getItemId()]);
            return true;
        });
        column.addView(nav, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        ViewCompat.setOnApplyWindowInsetsListener(nav, (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.navigationBars());
            v.setPadding(0, 0, 0, bars.bottom);
            return insets;
        });

        parent.addView(column, index, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        getBridge().addWebViewListener(new com.getcapacitor.WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) { syncSelection(webView.getUrl()); }
        });
    }

    private void go(String path) {
        String p = new JSONArray().put(path).toString();
        p = p.substring(1, p.length() - 1);
        getBridge().getWebView().evaluateJavascript(
            "window.__gfTab ? window.__gfTab(" + p + ") : window.location.assign(" + p + ")", null);
    }

    private void syncSelection(String url) {
        if (url == null || nav == null) return;
        String path = android.net.Uri.parse(url).getPath();
        if (path == null) return;
        int i;
        if (path.startsWith("/radio")) i = 1;
        else if (path.startsWith("/roster")) i = 2;
        else if (path.startsWith("/you") || path.startsWith("/dashboard") || path.startsWith("/login")) i = 3;
        else if (path.equals("/") || path.isEmpty()) i = 0;
        else return;
        syncing = true;
        nav.setSelectedItemId(i);
        syncing = false;
    }
}
