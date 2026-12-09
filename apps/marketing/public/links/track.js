/*
 * The private student's lesson tracker (docs/contracts/private-students.md).
 *
 * Ported from the app repo (public/track.js). Served at /track/<token> on
 * newdryve.com by apps/marketing/src/pages/track/[token].astro. It reads
 * GET /v1/track/:token from the API named in <meta name="newdryve-api"> and
 * shows the learner their progress, upcoming lessons and past lessons with
 * their instructor's notes. No framework and no build step: a classic script
 * that also loads under Node (module.exports), where the tests drive it with
 * a fake fetch and a fake document.
 *
 * Every piece of text from the API goes in through textContent, never as
 * HTML. The token is a bearer secret: it is never logged, stored or sent
 * anywhere but the API, and the page sends no Referer.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.NewdryveTrack = api;
    if (root.document) {
      var begin = function () { api.start({ window: root, document: root.document, fetch: root.fetch && root.fetch.bind(root) }); };
      if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', begin);
      else begin();
    }
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TIME_ZONE = 'Europe/London';
  var TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;
  var DEFAULT_API = 'https://api.newdryve.com';
  var APP_STORE_URL = 'https://apps.apple.com/gb/app/newdryve/id6795593802';
  var PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.newdryve.app';

  /** The three promises on the app card, word for word. */
  var APP_CARD_LINES = [
    'Book and pay through the app and every payment is protected by Newdryve.',
    'See your progress live after every lesson.',
    'Not working out? Switch to another verified instructor in a few taps.',
  ];

  var STATE_COPY = {
    loading: { title: 'Loading your lessons…', body: '' , status: 'Loading your lessons' },
    invalid: {
      title: 'This link isn’t working',
      body: 'It may have been reset or turned off. Ask your instructor to send you a new link.',
      status: 'This link isn’t working',
    },
    busy: {
      title: 'Too many tries just now',
      body: 'Wait a minute, then try again.',
      status: 'Too many tries. Wait a minute, then try again.',
    },
    error: {
      title: 'We couldn’t load your lessons',
      body: 'Check your connection and try again. Nothing has changed with your lessons.',
      status: 'Your lessons could not be loaded',
    },
  };

  // ── Reading the link and the API ─────────────────────────────────────────

  /** The token from /track/<token>, or null for anything that cannot be one. */
  function tokenFromPath(pathname) {
    var match = /^\/track\/([^/?#]+)\/?$/.exec(String(pathname || ''));
    if (!match) return null;
    var token;
    try { token = decodeURIComponent(match[1]); } catch (e) { return null; }
    return TOKEN_SHAPE.test(token) ? token : null;
  }

  /** The API origin from the page's meta tag: https only, no path. */
  function apiBaseFrom(content) {
    var value = String(content || '').trim().replace(/\/+$/, '');
    return /^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(value) ? value : DEFAULT_API;
  }

  /**
   * GET /v1/track/:token. Resolves to { state: 'ready', data }, or
   * { state: 'invalid' } for a link that does not work (404, or no token),
   * { state: 'busy' } when rate-limited, { state: 'error' } otherwise.
   */
  function loadTracking(options) {
    var token = options && options.token;
    var fetchImpl = options && options.fetch;
    if (!token || !TOKEN_SHAPE.test(token)) return Promise.resolve({ state: 'invalid' });
    if (typeof fetchImpl !== 'function') return Promise.resolve({ state: 'error' });
    var url = apiBaseFrom(options.apiBase) + '/v1/track/' + encodeURIComponent(token);
    return Promise.resolve()
      .then(function () {
        return fetchImpl(url, { method: 'GET', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { Accept: 'application/json' } });
      })
      .then(function (response) {
        if (response.status === 404) return { state: 'invalid' };
        if (response.status === 429) return { state: 'busy' };
        if (!response.ok) return { state: 'error' };
        return response.json().then(function (data) {
          return data && typeof data === 'object' && Array.isArray(data.upcoming) && Array.isArray(data.past)
            ? { state: 'ready', data: data }
            : { state: 'error' };
        });
      })
      .catch(function () { return { state: 'error' }; });
  }

  // ── Words ─────────────────────────────────────────────────────────────────

  function plural(count, one, many) {
    return count + ' ' + (count === 1 ? one : many || one + 's');
  }

  function formatDuration(minutes) {
    var total = Math.max(0, Math.round(Number(minutes) || 0));
    var hours = Math.floor(total / 60);
    var rest = total % 60;
    if (hours && rest) return plural(hours, 'hour') + ' ' + plural(rest, 'minute');
    if (hours) return plural(hours, 'hour');
    return plural(rest, 'minute');
  }

  function formatHours(hours) {
    var value = Math.round((Number(hours) || 0) * 10) / 10;
    return (value === 1 ? '1 hour' : String(value) + ' hours');
  }

  /** "10 hours", "1 hour", "4½ hours", "45 minutes", "1 hr 40 min": hours bought, as the app says them. */
  function hoursLabel(minutes) {
    var whole = Math.max(0, Math.round(Number(minutes) || 0));
    if (whole < 60) return plural(whole, 'minute');
    var hours = Math.floor(whole / 60);
    var rest = whole % 60;
    if (rest === 0) return plural(hours, 'hour');
    if (rest === 30) return hours + '½ hours';
    return hours + ' hr ' + rest + ' min';
  }

  /**
   * The learner's hours with their instructor, or null when the instructor
   * has recorded none: what is left, what their coming lessons hold, and
   * what they bought. Minutes from the API; the API never sends a price.
   */
  function hoursView(hours, instructorName) {
    if (!hours || typeof hours !== 'object') return null;
    var total = Math.max(0, Math.round(Number(hours.minutes_total) || 0));
    if (total <= 0) return null;
    var left = Math.max(0, Math.round(Number(hours.minutes_left) || 0));
    var booked = Math.max(0, Math.round(Number(hours.minutes_booked) || 0));
    return {
      leftText: hoursLabel(left),
      bookedText: booked > 0 ? hoursLabel(booked) : 'None',
      detail: 'Of ' + hoursLabel(total) + ' with ' + instructorName + '. Lessons already booked are counted.',
    };
  }

  function londonParts(iso) {
    var date = new Date(iso);
    if (!isFinite(date.getTime())) return null;
    return {
      day: new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date),
      label: new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(date),
      time: new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(date),
    };
  }

  /** "Today", "Tomorrow" or "Tuesday 20 October", in London. */
  function dayLabel(iso, now) {
    var parts = londonParts(iso);
    if (!parts) return '';
    var today = londonParts(new Date(now).toISOString());
    var tomorrow = londonParts(new Date(now + 86400000).toISOString());
    if (today && parts.day === today.day) return 'Today';
    if (tomorrow && parts.day === tomorrow.day) return 'Tomorrow';
    return parts.label;
  }

  function timeRange(startIso, endIso) {
    var start = londonParts(startIso);
    var end = londonParts(endIso);
    if (!start) return '';
    return end ? start.time + '–' + end.time : start.time;
  }

  function initialsOf(name) {
    var words = String(name || '').trim().split(/\s+/).filter(Boolean);
    return words.length ? words.slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') : 'N';
  }

  /** DVSA's five levels (ADR-080); the API sends the level's name as level_label. */
  var MAX_SKILL_LEVEL = 5;

  function skillView(skill) {
    var level = Math.min(MAX_SKILL_LEVEL, Math.max(1, Math.round(Number(skill && skill.level) || 1)));
    return {
      label: String((skill && skill.label) || 'Skill'),
      level: level,
      levelText: String((skill && skill.level_label) || '') + (skill && skill.level_label ? ' · ' : '') + 'level ' + level + ' of ' + MAX_SKILL_LEVEL,
      percent: level * (100 / MAX_SKILL_LEVEL),
    };
  }

  /** What the page shows, as plain strings and numbers, from the API's answer. */
  function viewModel(data, now) {
    var at = typeof now === 'number' ? now : Date.now();
    var instructor = (data && data.instructor) || {};
    var progress = (data && data.progress) || {};
    var firstName = data && data.student && data.student.first_name;
    var instructorName = instructor.display_name || 'Your instructor';
    var ratingCount = Number(instructor.rating_count) || 0;
    var ratingAvg = Number(instructor.rating_avg);
    var hasRating = ratingCount > 0 && isFinite(ratingAvg) && instructor.rating_avg != null;
    var upcoming = (data.upcoming || []).map(function (lesson) {
      return { day: dayLabel(lesson.starts_at, at), time: timeRange(lesson.starts_at, lesson.ends_at), duration: formatDuration(lesson.duration_minutes) };
    });
    var past = (data.past || []).map(function (lesson) {
      var done = lesson.status === 'completed';
      return {
        day: dayLabel(lesson.starts_at, at),
        time: timeRange(lesson.starts_at, lesson.ends_at),
        duration: formatDuration(lesson.duration_minutes),
        completed: done,
        statusText: done ? 'Completed' : 'Notes to follow',
        notes: done && lesson.notes ? String(lesson.notes) : null,
        skills: done ? (lesson.skills || []).map(skillView) : [],
      };
    });
    return {
      greeting: firstName ? 'Hi ' + firstName : 'Your driving lessons',
      instructor: {
        name: instructorName,
        initials: initialsOf(instructor.display_name),
        avatarUrl: typeof instructor.avatar_url === 'string' && /^https:\/\//.test(instructor.avatar_url) ? instructor.avatar_url : null,
        ratingText: hasRating ? (Math.round(ratingAvg * 10) / 10).toFixed(1) : null,
        ratingLabel: hasRating ? 'Rated ' + (Math.round(ratingAvg * 10) / 10).toFixed(1) + ' out of 5 from ' + plural(ratingCount, 'review') : null,
        ratingCountText: hasRating ? plural(ratingCount, 'review') : null,
      },
      progress: {
        lessons: Number(progress.lessons_completed) || 0,
        lessonsText: plural(Number(progress.lessons_completed) || 0, 'lesson'),
        hoursText: formatHours(progress.hours_completed),
        skills: (progress.skills || []).map(skillView),
        nextFocus: progress.next_focus ? String(progress.next_focus) : null,
      },
      hours: hoursView(data && data.hours, instructorName),
      upcoming: upcoming,
      past: past,
      empty: upcoming.length === 0 && past.length === 0,
    };
  }

  // ── The page ──────────────────────────────────────────────────────────────

  function node(doc, tag, attrs, children) {
    var element = doc.createElement(tag);
    var key;
    for (key in attrs || {}) {
      if (!Object.prototype.hasOwnProperty.call(attrs, key) || attrs[key] == null) continue;
      if (key === 'className') element.className = attrs[key];
      else if (key === 'text') element.textContent = attrs[key];
      else element.setAttribute(key, String(attrs[key]));
    }
    (children || []).forEach(function (child) {
      if (child == null || child === false) return;
      element.appendChild(typeof child === 'string' ? doc.createTextNode(child) : child);
    });
    return element;
  }

  function section(doc, id, title, children) {
    return node(doc, 'section', { className: 'panel', 'aria-labelledby': id }, [node(doc, 'h2', { id: id, text: title })].concat(children));
  }

  function emptyLine(doc, text) {
    return node(doc, 'p', { className: 'empty', text: text });
  }

  function skillRow(doc, skill) {
    return node(doc, 'li', { className: 'skill' }, [
      node(doc, 'div', { className: 'skill-head' }, [
        node(doc, 'span', { className: 'skill-name', text: skill.label }),
        node(doc, 'span', { className: 'skill-level', text: skill.levelText }),
      ]),
      node(doc, 'div', { className: 'bar', 'aria-hidden': 'true' }, [
        node(doc, 'span', { className: 'bar-fill level-' + skill.level }),
      ]),
    ]);
  }

  function lessonTime(doc, lesson) {
    return node(doc, 'p', { className: 'lesson-when' }, [
      node(doc, 'span', { className: 'lesson-day', text: lesson.day }),
      ' ',
      node(doc, 'span', { className: 'lesson-time', text: lesson.time + ' · ' + lesson.duration }),
    ]);
  }

  function instructorBlock(doc, model) {
    var who = model.instructor;
    var avatar = who.avatarUrl
      ? node(doc, 'img', { className: 'avatar', src: who.avatarUrl, alt: '', width: 56, height: 56, loading: 'lazy', referrerpolicy: 'no-referrer' })
      : node(doc, 'span', { className: 'avatar avatar-initials', 'aria-hidden': 'true', text: who.initials });
    if (who.avatarUrl && typeof avatar.addEventListener === 'function') {
      avatar.addEventListener('error', function () { avatar.hidden = true; });
    }
    return node(doc, 'div', { className: 'instructor' }, [
      avatar,
      node(doc, 'div', { className: 'instructor-text' }, [
        node(doc, 'p', { className: 'eyebrow', text: 'Your instructor' }),
        node(doc, 'p', { className: 'instructor-name', text: who.name }),
        who.ratingText
          ? node(doc, 'p', { className: 'rating', 'aria-label': who.ratingLabel }, [
            node(doc, 'span', { className: 'star', 'aria-hidden': 'true', text: '★' }),
            node(doc, 'span', { 'aria-hidden': 'true', text: ' ' + who.ratingText + ' · ' + who.ratingCountText }),
          ])
          : null,
      ]),
    ]);
  }

  function progressPanel(doc, model) {
    var p = model.progress;
    return section(doc, 'progress-title', 'Your progress', [
      node(doc, 'dl', { className: 'stats' }, [
        node(doc, 'div', { className: 'stat' }, [node(doc, 'dt', { text: 'Lessons done' }), node(doc, 'dd', { text: String(p.lessons) })]),
        node(doc, 'div', { className: 'stat' }, [node(doc, 'dt', { text: 'Time driven' }), node(doc, 'dd', { text: p.hoursText })]),
      ]),
      p.nextFocus
        ? node(doc, 'p', { className: 'focus' }, [node(doc, 'span', { className: 'focus-label', text: 'Next focus: ' }), p.nextFocus])
        : null,
      p.skills.length
        ? node(doc, 'ul', { className: 'skills', 'aria-label': 'Skills' }, p.skills.map(function (s) { return skillRow(doc, s); }))
        : emptyLine(doc, 'Your instructor records your skills after each lesson. They will appear here.'),
    ]);
  }

  /** Hours bought from the instructor: what is left, and what coming lessons hold. */
  function hoursPanel(doc, model) {
    var h = model.hours;
    return section(doc, 'hours-title', 'Your hours', [
      node(doc, 'dl', { className: 'stats' }, [
        node(doc, 'div', { className: 'stat' }, [node(doc, 'dt', { text: 'Hours left' }), node(doc, 'dd', { text: h.leftText })]),
        node(doc, 'div', { className: 'stat' }, [node(doc, 'dt', { text: 'Booked' }), node(doc, 'dd', { text: h.bookedText })]),
      ]),
      node(doc, 'p', { className: 'empty', text: h.detail }),
    ]);
  }

  function upcomingPanel(doc, model) {
    return section(doc, 'upcoming-title', 'Upcoming lessons', model.upcoming.length
      ? [node(doc, 'ul', { className: 'lessons' }, model.upcoming.map(function (lesson) {
        return node(doc, 'li', { className: 'lesson' }, [lessonTime(doc, lesson)]);
      }))]
      : [emptyLine(doc, 'No lessons booked yet. Your instructor will add your next one here.')]);
  }

  function pastPanel(doc, model) {
    var instructorName = model.instructor.name;
    return section(doc, 'past-title', 'Past lessons', model.past.length
      ? [node(doc, 'ul', { className: 'lessons' }, model.past.map(function (lesson) {
        return node(doc, 'li', { className: 'lesson' }, [
          lessonTime(doc, lesson),
          node(doc, 'p', { className: 'lesson-status ' + (lesson.completed ? 'is-done' : 'is-waiting'), text: lesson.statusText }),
          lesson.notes
            ? node(doc, 'div', { className: 'notes' }, [
              node(doc, 'p', { className: 'notes-label', text: 'Notes from ' + instructorName }),
              node(doc, 'p', { className: 'notes-text', text: lesson.notes }),
            ])
            : null,
          lesson.skills.length
            ? node(doc, 'ul', { className: 'skills compact', 'aria-label': 'Skills in this lesson' }, lesson.skills.map(function (s) { return skillRow(doc, s); }))
            : null,
        ]);
      }))]
      : [emptyLine(doc, 'After each lesson, your instructor’s notes will appear here.')]);
  }

  /** The tracker itself, replacing whatever the container held. */
  function renderReady(doc, container, model) {
    var parts = [
      node(doc, 'header', { className: 'hello' }, [
        node(doc, 'h1', { id: 'page-title', tabindex: '-1', text: model.greeting }),
        instructorBlock(doc, model),
      ]),
    ];
    // Hours bought show even before the first lesson is in the diary.
    if (model.hours) parts.push(hoursPanel(doc, model));
    if (model.empty) {
      parts.push(section(doc, 'empty-title', 'No lessons yet', [
        emptyLine(doc, 'When ' + model.instructor.name + ' adds your first lesson, it will show here with your progress and notes.'),
      ]));
    } else {
      parts.push(progressPanel(doc, model), upcomingPanel(doc, model), pastPanel(doc, model));
    }
    replace(container, parts);
  }

  /** Loading, a link that does not work, or a failure, said plainly. */
  function renderState(doc, container, state, onRetry) {
    var copy = STATE_COPY[state] || STATE_COPY.error;
    var children = [node(doc, 'h1', { id: 'page-title', tabindex: '-1', text: copy.title })];
    if (copy.body) children.push(node(doc, 'p', { text: copy.body }));
    if ((state === 'error' || state === 'busy') && typeof onRetry === 'function') {
      var button = node(doc, 'button', { type: 'button', className: 'button', text: 'Try again' });
      button.addEventListener('click', onRetry);
      children.push(button);
    }
    replace(container, [node(doc, 'section', { className: 'panel state state-' + state }, children)]);
  }

  function replace(container, children) {
    while (container.firstChild) container.removeChild(container.firstChild);
    children.forEach(function (child) { container.appendChild(child); });
  }

  function announce(doc, text) {
    var status = doc.getElementById && doc.getElementById('track-status');
    if (status) status.textContent = text;
  }

  /** Read the link, load the lessons and draw the page. Resolves to the state shown. */
  function start(env) {
    var doc = env.document;
    var win = env.window || {};
    var container = doc.getElementById('track');
    if (!container) return Promise.resolve('error');
    var meta = doc.querySelector && doc.querySelector('meta[name="newdryve-api"]');
    var apiBase = apiBaseFrom(meta && meta.getAttribute('content'));
    var token = tokenFromPath(win.location && win.location.pathname);
    var now = typeof env.now === 'function' ? env.now : Date.now;

    function run() {
      container.setAttribute('aria-busy', 'true');
      renderState(doc, container, 'loading');
      announce(doc, STATE_COPY.loading.status);
      return loadTracking({ token: token, apiBase: apiBase, fetch: env.fetch }).then(function (result) {
        container.setAttribute('aria-busy', 'false');
        if (result.state === 'ready') {
          var model = viewModel(result.data, now());
          renderReady(doc, container, model);
          announce(doc, model.empty ? 'No lessons yet' : 'Your lessons are up to date');
          if (doc.title !== undefined) doc.title = (model.greeting === 'Your driving lessons' ? 'Your driving lessons' : model.greeting + ': your driving lessons') + ' · Newdryve';
          return 'ready';
        }
        renderState(doc, container, result.state, function () {
          run().then(function () {
            var heading = doc.getElementById('page-title');
            if (heading && typeof heading.focus === 'function') heading.focus();
          });
        });
        announce(doc, (STATE_COPY[result.state] || STATE_COPY.error).status);
        return result.state;
      });
    }
    return run();
  }

  return {
    APP_STORE_URL: APP_STORE_URL,
    PLAY_STORE_URL: PLAY_STORE_URL,
    APP_CARD_LINES: APP_CARD_LINES,
    STATE_COPY: STATE_COPY,
    tokenFromPath: tokenFromPath,
    apiBaseFrom: apiBaseFrom,
    loadTracking: loadTracking,
    formatDuration: formatDuration,
    formatHours: formatHours,
    viewModel: viewModel,
    renderReady: renderReady,
    renderState: renderState,
    start: start,
  };
});
