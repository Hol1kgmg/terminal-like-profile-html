/* ========================================================
   [7] GitHub ペイン
   依存: profile.js (PROFILE.github, PROFILE.pinned)
   公開 API から PINNED / LANGUAGES / USER を取得し、コマンドの出力風に描画する
======================================================== */
(function () {
  var pane = document.getElementById("tp-gh");
  var user = encodeURIComponent(PROFILE.github);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // プロンプト + コマンド行を出し、出力を入れる箱を返す
  function section(cmd) {
    var head = el("div");
    head.appendChild(el("span", "tp-p", "~/github ❯ "));
    head.appendChild(el("span", "tp-cm", cmd));
    var body = el("div", "tp-gh-body");
    body.appendChild(el("div", "tp-d", "fetching…"));
    pane.appendChild(head);
    pane.appendChild(body);
    return body;
  }
  function bar(ratio) {
    var filled = Math.round(ratio * 10);
    return "▓".repeat(filled) + "░".repeat(10 - filled);
  }

  // 未認証 API は 60回/時/IP のため、タブを開いている間は sessionStorage に保存する。
  // pick で必要なフィールドだけ残す
  function ghCached(key, path, pick, render, body) {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    if (cached) return render(cached);
    fetch("https://api.github.com/" + path)
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (data) {
        data = pick(data);
        try { sessionStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
        render(data);
      })
      .catch(function (err) {
        [].concat(body).forEach(function (b) {
          b.textContent = "";
          b.appendChild(el("div", "tp-err", "error: " + err.message));
        });
      });
  }

  var userBody = section("gh api users/" + PROFILE.github);
  var pinBody = section("gh repo list --pinned");
  var langBody = section("gh repo list --stats");

  ghCached("tp-gh-user", "users/" + user, function (u) {
    return { bio: u.bio && u.bio.replace(/\s+/g, " "), public_repos: u.public_repos, followers: u.followers, following: u.following };
  }, function (u) {
    userBody.textContent = "";
    if (u.bio) userBody.appendChild(el("div", "tp-cm", u.bio));
    var stats = el("div");
    [["repos", u.public_repos], ["followers", u.followers], ["following", u.following]].forEach(function (s, i) {
      if (i) stats.appendChild(el("span", "tp-d", " · "));
      stats.appendChild(el("span", "tp-k", s[0] + " "));
      stats.appendChild(el("span", "tp-n", String(s[1])));
    });
    userBody.appendChild(stats);
  }, userBody);

  ghCached("tp-gh-repos-v2", "users/" + user + "/repos?sort=pushed&per_page=100", function (list) {
    return list.map(function (r) {
      return {
        name: r.name, html_url: r.html_url, language: r.language, pushed_at: r.pushed_at,
        description: r.description, fork: r.fork, stargazers_count: r.stargazers_count,
      };
    });
  }, function (all) {
    pinBody.textContent = "";
    PROFILE.pinned
      .map(function (name) { return all.filter(function (r) { return r.name === name; })[0]; })
      .filter(Boolean)
      .forEach(function (r) {
        var item = el("div", "tp-gh-item");
        var a = el("a", "tp-link", r.name);
        a.href = r.html_url;
        a.target = "_blank";
        a.rel = "noopener";
        if (r.description) a.title = r.description;
        item.appendChild(a);
        item.appendChild(el("div", "tp-d", (r.language || "—") + " · " + r.pushed_at.slice(0, 10) + " · ★" + r.stargazers_count));
        pinBody.appendChild(item);
      });

    // 言語の割合はリポジトリ数で数える（バイト数は repo ごとに API が要るため）
    var counts = {};
    all.forEach(function (r) { if (!r.fork && r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
    var total = Object.keys(counts).reduce(function (s, k) { return s + counts[k]; }, 0);
    langBody.textContent = "";
    Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a]; })
      .slice(0, 6)
      .forEach(function (k) {
        var r = el("div", "tp-gh-lang");
        r.appendChild(el("span", "tp-k", k));
        r.appendChild(el("span", "tp-s", bar(counts[k] / total)));
        r.appendChild(el("span", "tp-n", Math.round((counts[k] / total) * 100) + "%"));
        langBody.appendChild(r);
      });
  }, [pinBody, langBody]);
})();

// タイトルバーの時計
(function () {
  var clock = document.getElementById("tp-clock");
  function tick() {
    clock.textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  tick();
  setInterval(tick, 10000);
})();
