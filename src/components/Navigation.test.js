import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import Navigation from './Navigation';

let container;
let root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test('opens and closes the mobile menu', () => {
  act(() => root.render(<Navigation activeSection="home" onNavigate={jest.fn()} />));

  const toggle = container.querySelector('.nav-toggle');
  const menu = container.querySelector('#navigation-items');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(menu.classList.contains('nav-items-open')).toBe(false);

  act(() => toggle.click());
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(menu.classList.contains('nav-items-open')).toBe(true);

  act(() => toggle.click());
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(menu.classList.contains('nav-items-open')).toBe(false);
});

test('closes the menu after navigating', () => {
  const onNavigate = jest.fn();
  act(() => root.render(<Navigation activeSection="home" onNavigate={onNavigate} />));

  const toggle = container.querySelector('.nav-toggle');
  const publications = Array.from(container.querySelectorAll('.nav-link'))
    .find(button => button.textContent === 'Publications');
  act(() => toggle.click());
  act(() => publications.click());

  expect(onNavigate).toHaveBeenCalledWith('publications');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(container.querySelector('#navigation-items').classList.contains('nav-items-open')).toBe(false);
});
