const fs = require('fs');
const { loadApp, APP_PATH, HTML_PATH } = require('./setup/loadApp');

const STORAGE_KEY = 'ops-dashboard-theme';

function theme(document) {
  return document.documentElement.getAttribute('data-theme');
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('theme toggle (TODO-231)', () => {
  test('AC-4: defaults to dark when nothing (or an unknown value) is stored', async () => {
    let { document } = await loadApp();
    expect(theme(document)).toBe('dark');

    window.localStorage.setItem(STORAGE_KEY, '"><script>');
    ({ document } = await loadApp());
    expect(theme(document)).toBe('dark');
  });

  test('AC-1/AC-2: the header icon button switches data-theme and names the theme you will get', async () => {
    const { document } = await loadApp();
    const button = document.getElementById('theme-toggle');
    expect(document.getElementById('app-header').contains(button)).toBe(true);
    // Sun and moon icons; CSS shows the sun in dark (you get light) and the moon in light.
    expect(button.querySelector('svg.icon-sun')).not.toBeNull();
    expect(button.querySelector('svg.icon-moon')).not.toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Switch to light theme');
    expect(button.getAttribute('title')).toBe('Switch to light theme');

    button.click();
    expect(theme(document)).toBe('light');
    expect(button.getAttribute('aria-label')).toBe('Switch to dark theme');

    button.click();
    expect(theme(document)).toBe('dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light theme');
  });

  test('AC-3: the choice is saved in localStorage and restored on reload', async () => {
    let { document } = await loadApp();
    document.getElementById('theme-toggle').click();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');

    document.documentElement.removeAttribute('data-theme');
    ({ document } = await loadApp());
    expect(theme(document)).toBe('light');
  });

  test('AC-3: the head script applies the saved theme before app.js runs (no flash)', () => {
    const html = fs.readFileSync(HTML_PATH, 'utf8');
    const head = html.match(/<head>([\s\S]*)<\/head>/)[1];
    const script = head.match(/<script>([\s\S]*?)<\/script>/);
    expect(script).not.toBeNull();
    // It must run before the stylesheet is applied.
    expect(head.indexOf('<script>')).toBeLessThan(head.indexOf('style.css'));
    expect(script[1]).toContain(STORAGE_KEY);

    const run = () => new Function(script[1])();

    window.localStorage.setItem(STORAGE_KEY, 'light');
    document.documentElement.setAttribute('data-theme', 'dark');
    run();
    expect(theme(document)).toBe('light');

    window.localStorage.setItem(STORAGE_KEY, '"><script>');
    document.documentElement.setAttribute('data-theme', 'dark');
    run();
    expect(theme(document)).toBe('dark');
  });

  test('AC-2: no colour values live in app.js', () => {
    const source = fs.readFileSync(APP_PATH, 'utf8');
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
});
