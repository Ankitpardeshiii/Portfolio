document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compactScreen = window.matchMedia('(max-width: 700px)').matches;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const lowPower = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;

  if (reduceMotion || compactScreen || lowPower || (connection && connection.saveData) || !('IntersectionObserver' in window)) return;

  const chapters = [
    ['about', 'cherry', 8],
    ['projects', 'plains', 6],
    ['skills', 'snow', 9],
    ['experience', 'badlands', 6],
    ['certificates', 'end', 6],
    ['contact', 'caves', 6]
  ];
  const intersectingSections = new Map();
  let activeLayer = null;
  const random = (min, max) => Math.random() * (max - min) + min;

  const updateActiveLayer = (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) intersectingSections.set(entry.target, entry);
      else intersectingSections.delete(entry.target);
    });

    let mostVisible = null;
    intersectingSections.forEach((entry) => {
      if (!mostVisible || entry.intersectionRatio > mostVisible.intersectionRatio) mostVisible = entry;
    });

    const nextLayer = mostVisible && mostVisible.target.querySelector('.mc-biome-fx');
    if (nextLayer === activeLayer) return;
    if (activeLayer) activeLayer.classList.remove('is-active');
    activeLayer = nextLayer || null;
    if (activeLayer) activeLayer.classList.add('is-active');
  };

  const sectionObserver = new IntersectionObserver(updateActiveLayer, {
    threshold: [0, .12, .3, .55]
  });

  chapters.forEach(([id, biome, count]) => {
    const section = document.getElementById(id);
    if (!section) return;

    const layer = document.createElement('div');
    layer.className = `mc-biome-fx mc-biome-fx--${biome}`;
    layer.setAttribute('aria-hidden', 'true');

    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('span');
      particle.className = 'mc-biome-particle';
      particle.style.setProperty('--x', `${random(0, 100)}%`);
      particle.style.setProperty('--size', `${random(2, biome === 'snow' ? 5 : 4)}px`);
      particle.style.setProperty('--duration', `${random(biome === 'plains' ? 7 : 12, biome === 'plains' ? 12 : 22)}s`);
      particle.style.setProperty('--delay', `${random(-12, 0)}s`);
      particle.style.setProperty('--sway', `${random(-48, 48)}px`);
      layer.appendChild(particle);
    }

    section.prepend(layer);
    sectionObserver.observe(section);
  });
});
