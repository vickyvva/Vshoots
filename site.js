'use strict';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const wrap = (index, length) => (index + length) % length;
const pad = n => String(n).padStart(2, '0');

// Compact navigation and current section.
const header = one('#header');
const menu = one('#menu');
const navLinks = all('#navigation a');
const sections = all('main > section');
menu.hidden = false;
function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => toggleMenu(!header.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});
function updateNav() {
  header.classList.toggle('scrolled', window.scrollY > 60);
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= header.offsetHeight + 40) current = section;
  }
  if (Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1) {
    current = sections[sections.length - 1];
  }
  navLinks.forEach(link => {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNav, {passive: true});
window.addEventListener('resize', () => {
  toggleMenu(false);
  updateNav();
});
updateNav();

function allowSwipes(element, step) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  element.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = start.clientX - end.clientX;
    const dy = start.clientY - end.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      step(Math.sign(dx));
    }
    start = null;
  }, {passive: true});
}

// Only change the cover when the visitor asks.
const slides = all('.slides img');
const previews = all('.previews button');
let slide = 0;
function showSlide(index) {
  slide = wrap(index, slides.length);
  slides.forEach((img, i) => {
    img.classList.toggle('active', i === slide);
    img.setAttribute('aria-hidden', String(i !== slide));
    previews[i].setAttribute('aria-pressed', String(i === slide));
  });
  one('#number').textContent = pad(slide + 1);
  one('.line').style.setProperty('--progress', ((slide + 1) / slides.length * 100) + '%');
  one('#category').textContent = previews[slide].getAttribute('aria-label');
}
previews.forEach((button, i) => button.addEventListener('click', () => showSlide(i)));
one('#previous').addEventListener('click', () => showSlide(slide - 1));
one('#next').addEventListener('click', () => showSlide(slide + 1));
allowSwipes(one('.hero'), step => showSlide(slide + step));
one('.controls').hidden = false;

// The lightbox follows the active filter, including when wrapping around.
const viewer = one('#viewer');
const pictures = all('.gallery a');
const filters = all('.filters button');
let visible = pictures;
let frame = 0;
filters.forEach(button => button.addEventListener('click', () => {
  const type = button.textContent.trim();
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  pictures.forEach(link => {
    link.hidden = type !== 'All' && link.dataset.type !== type;
  });
  visible = pictures.filter(link => !link.hidden);
}));
one('.filters').hidden = false;
function showFrame(index) {
  frame = wrap(index, visible.length);
  const photo = visible[frame];
  const enlarged = one('#enlarged');
  enlarged.src = photo.href;
  enlarged.alt = photo.querySelector('img').alt;
  one('#position').textContent = photo.dataset.type + '   ·   ' + pad(frame + 1) + ' / ' + pad(visible.length);
}
pictures.forEach(link => link.addEventListener('click', event => {
  if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showFrame(visible.indexOf(link));
  viewer.showModal();
}));
one('#close').addEventListener('click', () => viewer.close());
one('#back').addEventListener('click', () => showFrame(frame - 1));
one('#forward').addEventListener('click', () => showFrame(frame + 1));
allowSwipes(one('.stage'), step => showFrame(frame + step));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
    return;
  }
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.matches('input, select, textarea')) return;
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const step = event.key === 'ArrowLeft' ? -1 : 1;
  if (viewer.open) showFrame(frame + step);
  else if (!header.classList.contains('open') && one('.hero').getBoundingClientRect().bottom > innerHeight / 2) {
    showSlide(slide + step);
  } else return;
  event.preventDefault();
});

// Draft enquiries in the user's chosen app. No form data is stored or sent here.
const date = one('#date');
const preferences = one('#preferences');
const whatsapp = one('#whatsapp');
const email = one('#email');
const whatsappBase = whatsapp.href;
const emailBase = email.href;
const today = new Date();
date.min = [today.getFullYear(), pad(today.getMonth() + 1), pad(today.getDate())].join('-');
function draft() {
  const session = one('#session').value;
  const city = one('#city').value.trim();
  const lines = ['Hi Vishal, I’d like to enquire about a shoot with Vshoots.'];
  if (session) lines.push('Session: ' + session);
  if (date.value && date.validity.valid) {
    const when = new Date(date.value + 'T12:00:00');
    lines.push('Preferred date: ' + when.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    }));
  }
  if (city) lines.push('Location: ' + city);
  lines.push('Could you share availability and pricing?');
  const message = encodeURIComponent(lines.join('\r\n'));
  whatsapp.href = whatsappBase + '?text=' + message;
  email.href = emailBase + '?subject=Vshoots%20booking%20enquiry&body=' + message;
}
for (const channel of [whatsapp, email]) {
  channel.addEventListener('click', event => {
    if (!date.reportValidity()) event.preventDefault();
    else draft();
  });
}
preferences.hidden = false;
preferences.addEventListener('input', draft);
preferences.addEventListener('change', draft);
draft();
