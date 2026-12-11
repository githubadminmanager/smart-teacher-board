// Client logic for /pricing and /account (real accounts, Stripe Checkout + sandbox fallback,
// instant payment verification, and school license quote requests).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const page = document.body?.dataset?.page || '';
  const cloud = document.body?.dataset?.cloud === 'true' || !window.location.hostname.endsWith('github.io');
  const pageLoadedAt = Date.now();

  const ERRORS = {
    invalid_email: 'כתובת הדוא״ל לא תקינה.',
    weak_password: 'הסיסמה חייבת להכיל לפחות 8 תווים.',
    email_exists: 'כבר קיים חשבון עם הדוא״ל הזה. נסו להתחבר.',
    invalid_credentials: 'דוא״ל או סיסמה שגויים.',
    wrong_password: 'הסיסמה הנוכחית שגויה.',
    too_many_requests: 'יותר מדי ניסיונות. המתינו דקה ונסו שוב.',
    login_required: 'יש להתחבר לחשבון כדי להמשיך לתשלום.',
    missing_fields: 'נא למלא את כל שדות החובה.'
  };

  async function api(path, body) {
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'failed'), { code: data.error || 'failed', status: res.status, data });
    return data;
  }

  function safeBillingUrl(url) {
    try {
      const u = new URL(String(url || ''), window.location.href);
      if (u.origin === window.location.origin) return u.href;
      if (u.protocol === 'https:' && (u.hostname === 'checkout.stripe.com' || u.hostname === 'billing.stripe.com')) return u.href;
    } catch (_) {}
    return '';
  }

  function showBanner(el, text, tone = 'ok') {
    if (!el) return;
    el.className = 'saas-banner ' + tone;
    el.textContent = text;
    el.hidden = false;
  }

  /* ================== PRICING PAGE ================== */
  if (page === 'pricing') {
    let yearly = false;
    let me = null;
    let pendingSandboxPlan = null;

    const btnM = $('bill-monthly');
    const btnY = $('bill-yearly');
    function drawPrices() {
      btnM.setAttribute('aria-pressed', String(!yearly));
      btnY.setAttribute('aria-pressed', String(yearly));
      $('pro-price').textContent = yearly ? '₪249' : '₪29';
      $('pro-unit').textContent = yearly ? 'לשנה (₪20.75 לחודש)' : 'לחודש';
      $('pro-note').textContent = yearly ? 'חוסכים ₪99 בשנה · פתיחה מיידית' : 'ביטול בכל עת · פתיחה מיידית';
    }
    btnM?.addEventListener('click', () => { yearly = false; drawPrices(); });
    btnY?.addEventListener('click', () => { yearly = true; drawPrices(); });
    drawPrices();

    const q = new URLSearchParams(window.location.search);
    if (q.get('canceled') === '1') {
      showBanner($('pricing-banner'), 'התשלום בוטל — לא בוצע שום חיוב. אפשר לנסות שוב בכל רגע.', 'warn');
    } else if (q.get('locked') === '1') {
      showBanner($('pricing-banner'), '🔒 החשבון שלך הגיע למכסת החינם. שדרגו ל־מורה Pro והגישה תיפתח באותה שנייה!', 'err');
    }

    async function loadMe() {
      if (!cloud) return;
      try {
        const data = await api('/api/auth/me');
        me = data.user;
        if (me) {
          const navAcc = $('nav-account');
          if (navAcc) navAcc.textContent = me.name || 'החשבון שלי';
          const starter = $('btn-starter');
          if (starter) {
            starter.href = 'account.html';
            starter.textContent = me.plan === 'pro' || me.plan === 'school' ? 'כבר במסלול מתקדם ✓' : 'לניהול החשבון שלי';
          }
          if (me.locked) {
            showBanner($('pricing-banner'), '🔒 החשבון שלך נעול כרגע — ברגע שתשלימו שדרוג, קריאת הלוח תיפתח מיד!', 'err');
          } else if (me.plan === 'pro' || me.plan === 'school') {
            showBanner($('pricing-banner'), `✓ המנוי הפעיל שלך: ${me.planLabel}${me.until ? ' (בתוקף עד ' + me.until + ')' : ''}`, 'ok');
          }
          const auto = q.get('autocheckout');
          if (auto && ['pro_monthly', 'pro_yearly', 'school_monthly'].includes(auto)) {
            window.history.replaceState(null, '', '/pricing');
            if (auto === 'pro_yearly') { yearly = true; drawPrices(); }
            startCheckout(auto === 'school_monthly' ? 'school_monthly' : 'pro');
          }
        }
      } catch (_) { /* guest */ }
    }
    loadMe();

    async function startCheckout(kind) {
      const planId = kind === 'pro' ? (yearly ? 'pro_yearly' : 'pro_monthly') : kind;
      if (!cloud) {
        window.location.assign('https://boardhelper-il.vercel.app/pricing');
        return;
      }
      if (!me) {
        window.location.assign('/account?mode=register&next=' + encodeURIComponent('/pricing?autocheckout=' + planId));
        return;
      }
      try {
        const res = await api('/api/billing/checkout', { planId });
        if (res.mode === 'stripe' && res.url) {
          const safe = safeBillingUrl(res.url);
          if (safe) { window.location.assign(safe); return; }
        }
        if (res.mode === 'sandbox') {
          pendingSandboxPlan = res.plan || { id: planId, nameHe: 'מורה Pro', priceIls: 29 };
          $('sandbox-desc').textContent = `מסלול נבחר: ${pendingSandboxPlan.nameHe} — ₪${pendingSandboxPlan.priceIls}. לחצו למטה לאישור מדומה ולפתיחה מיידית של החשבון.`;
          $('sandbox-err').textContent = '';
          $('sandbox-dialog').showModal();
        }
      } catch (err) {
        if (err.code === 'login_required') {
          window.location.assign('/account?mode=register&next=' + encodeURIComponent('/pricing'));
          return;
        }
        showBanner($('pricing-banner'), ERRORS[err.code] || 'לא הצלחנו לפתוח את דף התשלום. נסו שוב.', 'err');
      }
    }

    for (const btn of document.querySelectorAll('[data-checkout]')) {
      btn.addEventListener('click', () => startCheckout(btn.dataset.checkout));
    }

    $('sandbox-cancel')?.addEventListener('click', () => $('sandbox-dialog').close());
    $('sandbox-confirm')?.addEventListener('click', async () => {
      if (!pendingSandboxPlan) return;
      $('sandbox-confirm').disabled = true;
      $('sandbox-err').textContent = '';
      try {
        await api('/api/billing/sandbox-complete', { planId: pendingSandboxPlan.id });
        $('sandbox-dialog').close();
        window.location.assign('/account?unlocked=1');
      } catch (err) {
        $('sandbox-err').textContent = ERRORS[err.code] || 'אירעה שגיאה. נסו שוב.';
        $('sandbox-confirm').disabled = false;
      }
    });

    // School quote dialog
    $('btn-school-quote')?.addEventListener('click', () => {
      $('quote-msg').textContent = '';
      $('quote-dialog').showModal();
    });
    $('quote-close')?.addEventListener('click', () => $('quote-dialog').close());
    $('quote-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      $('quote-submit').disabled = true;
      $('quote-msg').className = 'form-msg';
      $('quote-msg').textContent = 'שולח בקשה…';
      try {
        const res = await api('/api/billing/school-quote', {
          school: $('q-school').value,
          contact: $('q-contact').value,
          email: $('q-email').value,
          teachers: Number($('q-teachers').value || 20),
          website: $('q-website')?.value || '',
          _loadedAt: pageLoadedAt
        });
        $('quote-msg').className = 'form-msg ok';
        $('quote-msg').textContent = `✓ הבקשה התקבלה! מספר פנייה: ${res.ticketId}. נחזור אליכם בהקדם.`;
        $('quote-form').reset();
      } catch (err) {
        $('quote-msg').textContent = ERRORS[err.code] || 'לא הצלחנו לשלוח את הבקשה. נסו שוב.';
      }
      $('quote-submit').disabled = false;
    });
  }

  /* ================== ACCOUNT PAGE ================== */
  if (page === 'account') {
    const q = new URLSearchParams(window.location.search);
    const nextUrl = (() => {
      const n = q.get('next') || '';
      // Browsers read "/\evil.com" as "//evil.com", so check the real origin.
      try {
        const u = new URL(n, window.location.href);
        return n.startsWith('/') && u.origin === window.location.origin ? u.pathname + u.search + u.hash : '';
      } catch (e) { return ''; }
    })();

    let googleSsoConfigured = false;
    let selectedRole = q.get('role') === 'teacher' ? 'teacher' : 'student';

    function setRole(role) {
      selectedRole = role === 'teacher' ? 'teacher' : 'student';
      $('pick-student')?.setAttribute('aria-pressed', String(selectedRole === 'student'));
      $('pick-teacher')?.setAttribute('aria-pressed', String(selectedRole === 'teacher'));
    }
    $('pick-student')?.addEventListener('click', () => setRole('student'));
    $('pick-teacher')?.addEventListener('click', () => setRole('teacher'));
    setRole(selectedRole);

    function showSsoNotice(text, isError = false) {
      const el = $('sso-msg');
      if (!el) return;
      el.className = 'edu-note' + (isError ? ' err' : '');
      el.textContent = text;
      el.hidden = !text;
    }

    $('btn-google-sso')?.addEventListener('click', () => {
      if (!cloud) {
        window.location.assign('https://boardhelper-il.vercel.app/account');
        return;
      }
      if (googleSsoConfigured) {
        const params = new URLSearchParams({ role: selectedRole });
        if (nextUrl) params.set('next', nextUrl);
        window.location.assign('/api/auth/google-start?' + params.toString());
        return;
      }
      showSsoNotice(
        'התחברות עם חשבון Google בית ספרי ממתינה להגדרת מפתחות Google OAuth בהגדרות האתר.'
      );
    });

    function renderAccount(user) {
      $('auth-view').hidden = !!user;
      $('dash-view').hidden = !user;
      if (!user) return;
      $('dash-hello').textContent = `שלום, ${user.name}!`;
      $('dash-email').textContent = user.email;
      $('p-name').value = user.name || '';

      const roleLabel = user.role === 'teacher' ? 'מורה' : 'תלמיד/ה';
      const pill = $('dash-pill');
      if (user.verifiedSchool) {
        pill.textContent = `✓ ${roleLabel} מאומת/ת (${user.schoolDomain})`;
      } else {
        pill.textContent = `✓ חשבון ${roleLabel} פעיל`;
      }
      pill.className = 'plan-pill active';

      if (user.role === 'student') {
        $('dash-plan-desc').textContent = 'מחובר/ת כתלמיד/ה — ניתן להצטרף לכיתות, לצפות בלוח החי, להשתמש במורה הפרטי וביוצר המבחנים. יצירת כיתה חדשה זמינה למורים בלבד.';
        if ($('btn-open-teacher')) $('btn-open-teacher').hidden = true;
      } else {
        $('dash-plan-desc').textContent = 'מחובר/ת כמורה — ניתן ליצור ולנהל כיתות, לשתף לוח חי ב־AI וגם להצטרף לכיתות אחרות.';
        if ($('btn-open-teacher')) $('btn-open-teacher').hidden = false;
      }
      if ($('p-pass-fields')) $('p-pass-fields').hidden = true;
    }

    async function bootAccount() {
      if (!cloud) {
        showBanner($('account-banner'), 'ניהול חשבונות פועל באתר הענן שלנו (boardhelper-il.vercel.app).', 'warn');
        $('auth-view').hidden = false;
        return;
      }
      const gParam = q.get('google');
      if (gParam === 'ok') {
        showBanner($('account-banner'), '✓ התחברת בהצלחה עם חשבון Google בית ספרי מאומת!', 'ok');
        window.history.replaceState(null, '', '/account');
      } else if (gParam === 'domain_blocked') {
        showSsoNotice('הכניסה מותרת אך ורק עם חשבון Google בית ספרי מאושר (לא כתובת Gmail אישית). נסו לבחור את חשבון בית הספר.', true);
        window.history.replaceState(null, '', '/account');
      } else if (gParam === 'unverified') {
        showSsoNotice('כתובת הדוא״ל בחשבון Google לא מאומתת.', true);
        window.history.replaceState(null, '', '/account');
      } else if (gParam === 'pending') {
        showSsoNotice('התחברות עם Google ממתינה להזנת מפתחות Google OAuth בהגדרות האתר.');
        window.history.replaceState(null, '', '/account');
      } else if (gParam === 'canceled') {
        showBanner($('account-banner'), 'ההתחברות עם Google בוטלה — אפשר לנסות שוב בכל רגע.', 'warn');
        window.history.replaceState(null, '', '/account');
      } else if (gParam === 'error' || gParam === 'invalid_state') {
        showBanner($('account-banner'), 'לא הצלחנו להשלים את ההתחברות מול Google. נסו שוב.', 'err');
        window.history.replaceState(null, '', '/account');
      }

      try {
        const data = await api('/api/auth/me');
        googleSsoConfigured = Boolean(data.googleSsoConfigured);
        if (data.user && nextUrl) {
          window.location.assign(nextUrl);
          return;
        }
        renderAccount(data.user);
      } catch (_) {
        renderAccount(null);
      }
    }
    bootAccount();

    $('profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      $('profile-save').disabled = true;
      $('profile-msg').className = 'form-msg';
      $('profile-msg').textContent = '';
      try {
        const body = { name: $('p-name').value };
        if ($('p-new').value) {
          body.currentPassword = $('p-cur').value;
          body.newPassword = $('p-new').value;
        }
        const res = await api('/api/auth/profile', body);
        $('p-cur').value = '';
        $('p-new').value = '';
        $('profile-msg').className = 'form-msg ok';
        $('profile-msg').textContent = '✓ הפרטים עודכנו בהצלחה.';
        $('dash-hello').textContent = `שלום, ${res.user.name}!`;
      } catch (err) {
        $('profile-msg').textContent = ERRORS[err.code] || 'לא הצלחנו לשמור שינויים.';
      }
      $('profile-save').disabled = false;
    });

    $('btn-logout')?.addEventListener('click', async () => {
      await api('/api/auth/logout', {}).catch(() => {});
      renderAccount(null, false);
      showBanner($('account-banner'), 'התנתקת מהחשבון בהצלחה.', 'warn');
    });

    $('btn-portal')?.addEventListener('click', async () => {
      $('btn-portal').disabled = true;
      try {
        const res = await api('/api/billing/portal', {});
        const safe = safeBillingUrl(res.url);
        if (safe) window.location.assign(safe);
      } catch (_) {
        showBanner($('account-banner'), 'לא ניתן לפתוח את פורטל החיובים כרגע.', 'err');
      }
      $('btn-portal').disabled = false;
    });

    $('btn-sim-lock')?.addEventListener('click', async () => {
      try {
        const res = await api('/api/auth/sandbox-lock', {});
        showBanner($('account-banner'), '🔒 הדמיית נעילה הופעלה! נסו להיכנס ל־/teacher או לשדרג ב־/pricing כדי לראות פתיחה מיידית.', 'err');
        renderAccount(res.user, false);
      } catch (_) {
        showBanner($('account-banner'), 'לא ניתן להפעיל הדמיית נעילה.', 'err');
      }
    });
  }

  /* ================== ABOUT CONTACT FORM ================== */
  if (page === 'about') {
    $('contact-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = $('contact-status');
      const btn = $('contact-submit');
      if (btn) btn.disabled = true;
      if (status) { status.className = 'contact-status'; status.textContent = 'שולח פנייה…'; }
      try {
        const res = await api('/api/billing/school-quote', {
          contact: $('c-name')?.value || '',
          school: $('c-school')?.value || '',
          email: $('c-email')?.value || '',
          message: $('c-msg')?.value || '',
          website: $('c-website')?.value || '',
          _loadedAt: pageLoadedAt
        });
        if (status) {
          status.className = 'contact-status ok';
          status.textContent = `✓ הפנייה התקבלה ונשמרה! מספר פנייה: ${res.ticketId}. נחזור אליכם בהקדם.`;
        }
        $('contact-form')?.reset();
      } catch (err) {
        if (status) status.textContent = ERRORS[err.code] || 'לא הצלחנו לשלוח את הפנייה. בדקו את הפרטים ונסו שוב.';
      }
      if (btn) btn.disabled = false;
    });
  }

  /* ================== SECURITY PRINT BUTTON ================== */
  if (page === 'security') {
    $('btn-print-security')?.addEventListener('click', () => window.print());
  }
})();
