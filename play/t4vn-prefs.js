/* T4VN shared preferences (theme, lang). Loaded as a classic script in <head> so the theme is applied
   before first paint (the CSP forbids inline scripts). On *.t4vn.com the cookies are scoped to the parent
   domain so every T4VN site reads the same value; in the native apps they stay local to the WebView.
   Light is the default; dark only when the visitor chose it. The OS setting is ignored. */
(function () {
    var P = (window.t4vnPref = {
        get: function (n) {
            var v = '', c = document.cookie.split(';');
            for (var i = 0; i < c.length; i++) {
                var p = c[i].replace(/^\s+/, '');
                if (p.indexOf(n + '=') === 0) v = p.slice(n.length + 1); /* newest cookie is listed last */
            }
            return v;
        },
        set: function (n, v) {
            try {
                var shared = /(^|\.)t4vn\.com$/.test(location.hostname);
                var a = ';path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
                if (shared) document.cookie = n + '=;max-age=0' + a;
                document.cookie = n + '=' + v + ';max-age=31536000' + a + (shared ? ';domain=.t4vn.com' : '');
            } catch (e) { }
            try { localStorage.setItem('t4vn_' + n, v); } catch (e) { }
        },
        read: function (n) {
            var v = P.get(n);
            if (!v) { try { v = localStorage.getItem('t4vn_' + n) || ''; } catch (e) { } }
            return v;
        },
        apply: function (t) {
            var r = document.documentElement;
            r.setAttribute('data-theme', t);
            r.style.colorScheme = t;
            var m = document.querySelector('meta[name="theme-color"]');
            if (m) m.setAttribute('content', t === 'dark' ? '#14110f' : '#dbe4c6');
        }
    });
    P.apply(P.read('theme') === 'dark' ? 'dark' : 'light');
    /* Pick up a theme changed on another T4VN site while this tab was open or in bfcache. */
    function sync() {
        var t = P.get('theme');
        if ((t === 'light' || t === 'dark') && t !== document.documentElement.getAttribute('data-theme')) {
            P.apply(t);
            document.dispatchEvent(new CustomEvent('t4vn:theme', { detail: t }));
        }
    }
    window.addEventListener('pageshow', function (e) { if (e.persisted) sync(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
})();
