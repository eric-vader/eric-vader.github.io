// Checks the recommendation form. With the Telegram login on, requests.js then
// stores the request. Otherwise the form becomes a message the student sends
// themselves, and nothing leaves the page from here.
{
  const form = document.getElementById('request');
  if (form) {
    const live = document.getElementById('firebase-config') && import('./requests.js');
    const $ = id => document.getElementById(id);
    const ready = $('ready'), notice = $('notice');
    const fields = [...form.querySelectorAll('input, select, textarea')];

    const problem = el => {
      if (!el.value.trim() && el.required) return el.tagName === 'SELECT' ? 'Choose one.' : 'Fill this in.';
      if (el.type === 'email' && !el.validity.valid) return 'Check this address. It should look like name@example.com.';
      if (el.type === 'date' && el.value && days(el.value) < 0) return 'This date has passed.';
      if (!el.validity.valid) return 'Check this answer.';
      return '';
    };
    const days = iso => {
      const [y, m, d] = iso.split('-').map(Number), now = new Date();
      return Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    };
    const check = el => {
      const text = problem(el);
      $(el.id.replace('f-', 'e-')).textContent = text;
      el.setAttribute('aria-invalid', String(!!text));
      return !text;
    };

    // Clear an error while typing. Waiting for blur would move the page under a
    // click on the button.
    form.addEventListener('input', e => {
      if (e.target.getAttribute('aria-invalid') === 'true') check(e.target);
    });
    form.addEventListener('change', e => {
      if (e.target.type === 'date') {
        const left = e.target.value ? days(e.target.value) : Infinity;
        notice.hidden = !(left >= 0 && left < Number(form.dataset.notice));
      }
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = fields.filter(el => !check(el));
      if (bad.length) { bad[0].focus(); return; }
      const value = id => ($('f-' + id) ? $('f-' + id).value.trim() : '');
      const subject = `Recommendation request: ${value('name')}${value('deadline') ? `, due ${value('deadline')}` : ''}`;
      const body = fields.filter(el => el.value.trim()).map(el => `${el.dataset.label}: ${el.value.trim()}`).join('\n\n');
      if (live) {
        const button = form.querySelector('[type=submit]');
        button.disabled = true;
        const error = await (await live).submit({ name: value('name'), deadline: value('deadline'), message: body });
        button.disabled = false;
        $('send-error').textContent = error;
        if (!error) { form.reset(); notice.hidden = true; }
        return;
      }
      $('message').textContent = `Subject: ${subject}\n\n${body}`;
      form.hidden = true;
      ready.hidden = false;
      $('copied').textContent = '';
      ready.focus();
      const to = form.dataset.email;
      if (to) location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
    });

    $('edit')?.addEventListener('click', () => { ready.hidden = true; form.hidden = false; fields[0].focus(); });
    $('copy')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('message').textContent);
        $('copied').textContent = 'Copied. Paste it into an email.';
      } catch {
        getSelection().selectAllChildren($('message'));
        $('copied').textContent = 'Your browser blocked copying. The text is selected, so copy it from there.';
      }
    });
  }
}
