'use strict';
const features = {
  trailer: ['DotBot Arcade', 'Learn Morse code with Rob, then race Rusty in Survival.'],
  gameplay: ['Survival mode', 'Listen to the dots and dashes. Tap the matching letter before time runs out. Watch for Rusty’s fast round.'],
  foundry: ['Rob’s SOS', 'One loose chain. A pool of molten metal. Rob has a message.'],
  mayday: ['Mayday', 'Rob takes the helm. Something is moving under the waves.'],
  intruder: ['The Intruder', 'Rob thought he had the lift to himself.']
};
const player = document.querySelector('dialog');
const video = player.querySelector('video');
const alertBox = player.querySelector('[role="alert"]');
// Build local caption cues so that opening the folder offline also works.
const cues = {
  trailer: [[0, 2.15, '[Chains rattle]'],[2.2,4.35,'[Waves crash]'],[4.4,5.26,'[Wood splinters]'],[5.35,6.55,'Heeere’s Rusty!']],
  gameplay: [[0, 3, '[Arcade music]']],
  foundry: [[0, 2.5, '[Machinery rumbles]'], [2.68, 4.61, '[Rob beeps SOS]'], [5, 7.2, '[Steam hisses]']],
  mayday: [[0, 2.5, '[Waves crash]'], [6.18, 8.55, '[Rob beeps SOS]']],
  intruder: [[0, 2, '[The lift rattles]'], [2.5, 5.25, '[An axe splinters the wood]'], [5.35, 6.65, 'Heeere’s Rusty!'], [6.7, 8.80, '[Rob beeps SOS]']]
};
let track, trigger;
function caption(key) {
  if (!window.VTTCue || !video.addTextTrack) return;
  if (!track) track = video.addTextTrack('captions','English','en');
  const mode = track.mode;
  track.mode = 'hidden';
  for (const c of Array.from(track.cues || [])) track.removeCue(c);
  for (const item of cues[key]) track.addCue(new VTTCue(...item));
  if (key !== 'gameplay') {
    const start = key === 'trailer' ? 6.6 : 9.2;
    track.addCue(new VTTCue(start, start + 1.06, '[K: dash dot dash]'));
    track.addCue(new VTTCue(start + 1.07, start + 2.09, '[M: dash dash]'));
    track.addCue(new VTTCue(start + 2.10, start + 3.55, '[Dash dot dash]'));
    track.addCue(new VTTCue(start + 5, start + 6.6, '[Arcade music]'));
  }
  track.mode = mode;
}
for (const button of document.querySelectorAll('[data-watch]')) {
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => {
    trigger = button;
    const key = button.dataset.watch;
    const [title, description] = features[key];
    player.querySelector('#now').textContent = title;
    player.querySelector('#guide').textContent = description;
    alertBox.hidden = true;
    player.showModal();
    video.src = 'media/' + key + (key === 'gameplay' ? '.mp4' : '-smooth.mp4');
    caption(key);
    video.play().catch(() => { if (video.error) alertBox.hidden = false; });
  });
}
video.addEventListener('error', () => { if (player.open && video.error) alertBox.hidden = false; });
player.querySelector('#close').addEventListener('click', () => player.close());
player.addEventListener('click', event => {
  if (event.target !== player) return;
  const b = player.getBoundingClientRect();
  if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) player.close();
});
player.addEventListener('close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
  trigger?.focus({preventScroll:true});
});
window.addEventListener('pagehide', () => video.pause());
