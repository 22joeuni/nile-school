'use strict';
/* Shared messages view (parent <-> teacher) */
window.MessageView = async function messagesView(ctx) {
  const { icon, esc, api, toast, fmtTime, relTime, avatar, fmtDate } = window.UI;
  const data = await api('/api/messages');
  const dir = await api('/api/directory').catch(() => ({ users: [] }));
  const threads = data.threads || [];
  let activeId = threads[0] ? threads[0].userId : null;

  function threadPane() {
    const t = threads.find((x) => x.userId === activeId);
    if (!t) return `<div class="empty"><div class="e-ico">${icon('message')}</div>اختار محادثة من القائمة</div>`;
    return `
      <div class="msg-head">
        ${avatar(t.name, t.hue, 40)}
        <div style="flex:1"><strong style="font-size:14px">${esc(t.name)}</strong>
        <div class="small muted">${esc(t.subject || '')}</div></div>
        <span class="badge info">${esc(t.role === 'teacher' ? 'مدرس' : t.role === 'parent' ? 'ولي أمر' : t.role)}</span>
      </div>
      <div class="msg-body" id="msg-body">
        ${t.messages.map((m) => {
          const mine = m.fromUserId === ctx.user.id;
          return `<div class="bubble ${mine ? 'me' : 'them'}">${esc(m.body)}<span class="when">${fmtDate(m.at)} · ${fmtTime(m.at)}</span></div>`;
        }).join('')}
      </div>
      <form class="msg-compose" id="compose">
        <input class="input" name="body" placeholder="اكتب رسالتك..." autocomplete="off" required />
        <button class="btn" type="submit">${icon('send')} إرسال</button>
      </form>`;
  }

  function listPane() {
    return `<div class="msg-list" id="msg-list">
      ${threads.length ? threads.map((t) => `
        <button class="msg-thread ${t.userId === activeId ? 'active' : ''}" data-thread="${t.userId}">
          ${avatar(t.name, t.hue, 38)}
          <div class="grow">
            <div class="row between"><strong>${esc(t.name)}</strong><span class="small muted" style="font-size:10.5px">${relTime(t.last.at)}</span></div>
            <p>${esc(t.last.body)}</p>
          </div>
          ${t.unread ? '<span class="badge bad">جديد</span>' : ''}
        </button>`).join('') : `<div class="empty"><div class="e-ico">${icon('message')}</div>مفيش رسائل بعد</div>`}
      <div style="padding:12px"><button class="btn ghost sm block" id="new-msg">${icon('plus')} رسالة جديدة</button></div>
    </div>`;
  }

  const html = `<div class="msg-layout" id="msg-root">${listPane()}<div class="msg-pane" id="msg-pane">${threadPane()}</div></div>`;

  async function mount(root) {
    const el = root.querySelector('#msg-root');
    if (!el) return;

    const scrollBody = () => { const b = el.querySelector('#msg-body'); if (b) b.scrollTop = b.scrollHeight; };
    const markRead = () => {
      const t = threads.find((x) => x.userId === activeId);
      if (!t || !t.unread) return;
      t.unread = 0;
      api('/api/messages/read', { method: 'POST', body: { userId: activeId } }).catch(() => {});
      const list = el.querySelector('#msg-list');
      if (list) list.outerHTML = listPane();
    };
    const rerender = () => {
      el.innerHTML = `${listPane()}<div class="msg-pane" id="msg-pane">${threadPane()}</div>`;
      scrollBody();
    };
    scrollBody();
    markRead();

    // listeners live on #msg-root, which is thrown away when the route changes,
    // so a second visit cannot stack a second handler (that sent messages twice)
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-thread]');
      if (!b) return;
      activeId = b.dataset.thread;
      rerender();
      markRead();
    });

    el.addEventListener('submit', async (e) => {
      if (e.target.id !== 'compose') return;
      e.preventDefault();
      const input = e.target.querySelector('input[name=body]');
      const text = input.value.trim();
      if (!text) return;
      try {
        await api('/api/messages', { method: 'POST', body: { toUserId: activeId, body: text } });
        const t = threads.find((x) => x.userId === activeId);
        if (t) {
          t.messages.push({ id: 'tmp', fromUserId: ctx.user.id, toUserId: activeId, body: text, at: new Date().toISOString() });
          t.last = t.messages[t.messages.length - 1];
        }
        rerender();
        toast('اتبعتت الرسالة', 'ok');
      } catch (err) { toast(err.message, 'err'); }
    });

    el.addEventListener('click', (e) => {
      if (!e.target.closest('#new-msg')) return;
      const options = (dir.users || []).filter((u) => !threads.some((t) => t.userId === u.id));
      window.UI.modal({
        title: 'رسالة جديدة',
        body: options.length ? `<div class="list">${options.map((u) => `
          <button class="list-item" style="width:100%;background:none;border:0;border-bottom:1px dashed #eef1f7;text-align:right;cursor:pointer" data-pick="${u.id}">
            ${avatar(u.name, 200, 36)}
            <div class="grow"><strong>${esc(u.name)}</strong><span class="small muted">${esc(u.subject || u.role)}</span></div>
            ${icon('arrow')}
          </button>`).join('')}</div>` : '<div class="empty">مفيش جهات اتصال متاحة</div>',
        onMount(m, close) {
          m.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
            close();
            const u = options.find((x) => x.id === b.dataset.pick);
            if (!u) return;
            if (!threads.some((t) => t.userId === u.id)) {
              threads.unshift({ userId: u.id, name: u.name, role: u.role, hue: 200, subject: u.subject || '', messages: [], last: { body: 'ابدأ المحادثة', at: new Date().toISOString() }, unread: 0 });
            }
            activeId = u.id;
            rerender();
          }));
        },
      });
    });
  }

  return { html, mount };
};
