/* Переключение адреса демо-ссылок презентации на ПК в локальной сети.
   Адрес хранится в localStorage браузера каждого ПК. */
(function () {
    var KEY = 'wms_demo_base';
    var DEFAULT = 'http://localhost:5173';

    function base() {
        return (localStorage.getItem(KEY) || DEFAULT).replace(/\/+$/, '');
    }

    function apply() {
        var b = base();
        var links = document.querySelectorAll('.demolinks a');
        for (var i = 0; i < links.length; i++) {
            if (!links[i].getAttribute('data-path')) {
                var u = links[i].getAttribute('href');
                links[i].setAttribute('data-path', u.replace(DEFAULT, ''));
            }
            links[i].href = b + links[i].getAttribute('data-path');
        }
        var lbl = document.getElementById('baseLabel');
        if (lbl) { lbl.textContent = b; }
    }

    function ask() {
        var v = window.prompt(
            'Адрес веб-приложения в локальной сети (например http://192.168.0.77:5173)',
            base()
        );
        if (v) {
            localStorage.setItem(KEY, v.trim());
            apply();
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        var bar = document.querySelector('.bar');
        if (bar) {
            var first = bar.querySelector('span');
            if (first) {
                first.insertAdjacentHTML('beforeend', ' · <span id="baseLabel"></span>');
            }
            var btn = document.createElement('button');
            btn.textContent = 'Адрес сервера';
            btn.onclick = ask;
            var groups = bar.querySelectorAll('span');
            var last = groups[groups.length - 1];
            if (last) { last.insertBefore(btn, last.firstChild); }
        }
        apply();
    });
})();