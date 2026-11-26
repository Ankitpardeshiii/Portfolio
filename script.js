document.addEventListener('DOMContentLoaded', () => {
  if (window.mcPreloaderFailsafe) window.clearTimeout(window.mcPreloaderFailsafe);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.config({ nullTargetWarn: false });

    if (!prefersReducedMotion) {
      window.gsap.to('.mc-hero-bg-layer', {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: '#home',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7
        }
      });
    }
  }

  /* ==========================================
     SPLIT-TEXT UTILITY (NO FRAGILE PLUGINS)
     ========================================== */
  function splitTextElements(selector) {
    const elements = document.querySelectorAll(selector);
    elements.forEach((el) => {
      if (el.dataset.splitDone === 'true') return;
      const text = el.textContent.trim();
      if (!text) return;
      el.dataset.splitDone = 'true';
      el.setAttribute('aria-label', text);
      el.innerHTML = '';

      const words = text.split(/\s+/);
      words.forEach((word, wIdx) => {
        const wordSpan = document.createElement('span');
        wordSpan.className = 'split-word';
        wordSpan.setAttribute('aria-hidden', 'true');

        Array.from(word).forEach((char) => {
          const charSpan = document.createElement('span');
          charSpan.className = 'split-char';
          charSpan.textContent = char;
          wordSpan.appendChild(charSpan);
        });

        el.appendChild(wordSpan);
        if (wIdx < words.length - 1) {
          el.appendChild(document.createTextNode(' '));
        }
      });
    });
  }

  if (!prefersReducedMotion) {
    splitTextElements('.js-split-text');
  }

  /* ==========================================
     PRELOADER & HERO ENTRANCE CHOREOGRAPHY
     ========================================== */
  const preloader = document.getElementById('mc-preloader');
  const preloaderPct = document.getElementById('mc-preloader-pct');
  const preloaderFill = document.getElementById('mc-preloader-fill');
  const preloaderBar = document.getElementById('mc-preloader-bar');
  const preloaderStage = document.getElementById('mc-preloader-stage');
  const preloaderMessage = document.getElementById('mc-preloader-message');
  const preloaderProgressState = document.getElementById('mc-preloader-progress-state');
  const preloaderLandscape = preloader && preloader.querySelector('.mc-preloader-landscape');
  const preloaderParticles = document.getElementById('mc-preloader-particles');
  const preloaderSkip = document.getElementById('mc-preloader-skip');
  let heroAnimated = false;

  function runHeroEntrance() {
    if (heroAnimated) return;
    heroAnimated = true;

    if (prefersReducedMotion || !hasGSAP) return;

    const tl = window.gsap.timeline({ defaults: { ease: 'power3.out' } });
    const titleLines = document.querySelectorAll('.mc-hero-name-line');

    tl.from('[data-hero-anim="eyebrow"]', { y: 18, opacity: 0, duration: 0.55 })
      .from(
        titleLines.length ? titleLines : '[data-hero-anim="title"]',
        { yPercent: 110, opacity: 0, duration: 0.78, stagger: 0.12 },
        '-=0.3'
      )
      .from('[data-hero-anim="role"]', { y: 18, opacity: 0, duration: 0.5 }, '-=0.45')
      .from('[data-hero-anim="tagline"]', { y: 20, opacity: 0, duration: 0.55 }, '-=0.35')
      .from('[data-hero-anim="actions"]', { y: 20, opacity: 0, duration: 0.5 }, '-=0.35')
      .from('[data-hero-anim="coords"]', { opacity: 0, duration: 0.45 }, '-=0.3')
      .from('[data-hero-anim="globe"]', { scale: 0.94, opacity: 0, duration: 0.85, ease: 'power2.out' }, '-=0.75');
  }

  if (preloader && !preloader.classList.contains('is-done')) {
    document.body.classList.add('is-locked');
    const startedAt = performance.now();
    const progress = { value: 0 };
    const messages = [
      'Generating Overworld...',
      'Preparing terrain...',
      'Loading biomes...',
      'Growing the forests...',
      'Generating structures...',
      'Preparing the adventure...'
    ];
    let landscapeReady = false;
    let pageReady = document.readyState === 'complete';
    let earthReady = window.mcEarthReady === true;
    let targetProgress = 0;
    let dismissed = false;
    let completionTimer = 0;

    const renderProgress = () => {
      const value = Math.round(progress.value);
      if (preloaderPct) preloaderPct.textContent = `${value}%`;
      if (preloaderFill) preloaderFill.style.width = `${value}%`;
      if (preloaderBar) preloaderBar.setAttribute('aria-valuenow', String(value));
    };

    const setProgress = (value) => {
      if (dismissed || value <= targetProgress) return;
      targetProgress = value;

      if (hasGSAP && !prefersReducedMotion) {
        window.gsap.to(progress, {
          value,
          duration: Math.min(1, Math.max(0.35, (value - progress.value) / 55)),
          ease: 'power2.out',
          overwrite: true,
          onUpdate: renderProgress
        });
      } else {
        progress.value = value;
        renderProgress();
      }
    };

    const setMessage = (message) => {
      if (!preloaderMessage || preloaderMessage.textContent === message) return;
      if (!hasGSAP || prefersReducedMotion) {
        preloaderMessage.textContent = message;
        return;
      }

      window.gsap.to(preloaderMessage, {
        y: -5,
        opacity: 0,
        duration: 0.16,
        onComplete: () => {
          preloaderMessage.textContent = message;
          window.gsap.fromTo(preloaderMessage, { y: 5, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.28,
            ease: 'power2.out'
          });
        }
      });
    };

    const addPreloaderParticles = () => {
      if (!preloaderParticles || prefersReducedMotion) return;
      const count = window.matchMedia('(max-width: 600px)').matches ? 7 : 14;
      for (let i = 0; i < count; i += 1) {
        const particle = document.createElement('span');
        particle.className = 'mc-preloader-particle';
        particle.style.setProperty('--particle-x', `${Math.random() * 100}%`);
        particle.style.setProperty('--particle-size', `${2 + Math.random() * 3}px`);
        particle.style.setProperty('--particle-delay', `${-Math.random() * 12}s`);
        particle.style.setProperty('--particle-duration', `${8 + Math.random() * 9}s`);
        particle.style.setProperty('--particle-drift', `${-36 + Math.random() * 72}px`);
        preloaderParticles.appendChild(particle);
      }
    };

    const finishEntrance = () => {
      preloader.classList.add('is-done');
      document.body.classList.remove('is-locked');
      runHeroEntrance();
    };

    const dismissPreloader = (timedOut) => {
      if (dismissed) return;
      dismissed = true;
      window.clearTimeout(completionTimer);
      window.clearTimeout(safetyTimer);
      window.clearInterval(messageTimer);

      const worldReady = landscapeReady && pageReady && earthReady;
      if (timedOut && !worldReady) {
        setMessage('Entering while the world finishes loading...');
        if (preloaderProgressState) preloaderProgressState.textContent = 'CONTINUING';
      } else {
        setMessage("Entering Ankit's World...");
        if (preloaderProgressState) preloaderProgressState.textContent = 'WORLD READY';
      }

      if (hasGSAP && !prefersReducedMotion) {
        window.gsap.to(preloader, {
          opacity: 0,
          duration: 0.85,
          ease: 'power2.inOut',
          onComplete: finishEntrance
        });
        window.gsap.to('.mc-preloader-scene', { scale: 1.055, duration: 0.95, ease: 'power2.inOut' });
        window.gsap.to('.mc-preloader-inner', { y: -12, opacity: 0, duration: 0.65, ease: 'power2.in' });
      } else {
        finishEntrance();
      }
    };

    const updateMilestones = () => {
      if (dismissed) return;

      const readyProgress = (landscapeReady ? 20 : 0) + (pageReady ? 60 : 0) + (earthReady ? 20 : 0);
      setProgress(readyProgress);

      if (preloaderStage) {
        if (!landscapeReady) preloaderStage.textContent = 'Loading landscape texture';
        else if (!pageReady) preloaderStage.textContent = 'Preparing portfolio assets';
        else if (!earthReady) preloaderStage.textContent = 'Building the voxel world';
        else preloaderStage.textContent = 'World initialized';
      }

      if (landscapeReady && pageReady && earthReady) {
        if (preloaderProgressState) preloaderProgressState.textContent = 'READY TO ENTER';
        setMessage("Entering Ankit's World...");
        const remaining = Math.max(0, 1400 - (performance.now() - startedAt));
        completionTimer = window.setTimeout(() => dismissPreloader(false), remaining);
      }
    };

    const markLandscapeReady = (loaded) => {
      if (landscapeReady) return;
      landscapeReady = true;
      if (!loaded && preloaderStage) preloaderStage.textContent = 'Using the Overworld fallback';
      updateMilestones();
    };

    const markEarthReady = () => {
      earthReady = true;
      updateMilestones();
    };

    addPreloaderParticles();
    renderProgress();

    if (preloaderLandscape) {
      preloaderLandscape.addEventListener('load', () => markLandscapeReady(true), { once: true });
      preloaderLandscape.addEventListener('error', () => markLandscapeReady(false), { once: true });
      if (preloaderLandscape.complete) markLandscapeReady(preloaderLandscape.naturalWidth > 0);
    } else {
      markLandscapeReady(false);
    }

    window.addEventListener('load', () => {
      pageReady = true;
      updateMilestones();
    }, { once: true });
    window.addEventListener('mc-earth-ready', markEarthReady, { once: true });
    if (window.mcEarthReady) markEarthReady();
    updateMilestones();

    let messageIndex = 0;
    const messageTimer = window.setInterval(() => {
      if (dismissed || (landscapeReady && pageReady && earthReady)) return;
      messageIndex = (messageIndex + 1) % messages.length;
      setMessage(messages[messageIndex]);
    }, 2100);

    const safetyTimer = window.setTimeout(() => {
      if (!dismissed) dismissPreloader(true);
    }, 7000);

    if (preloaderSkip) {
      preloaderSkip.addEventListener('click', () => dismissPreloader(true), { once: true });
    }
  } else {
    if (preloader) preloader.classList.add('is-done');
    runHeroEntrance();
  }

  /* ==========================================
     CUSTOM CURSOR (DESKTOP FINE POINTER ONLY)
     ========================================== */
  const ball = document.getElementById('ball');
  const ballLabel = document.getElementById('ball-label');

  if (ball && !isTouchDevice && !prefersReducedMotion) {
    window.addEventListener('mousemove', (e) => {
      if (hasGSAP) {
        window.gsap.set(ball, { x: e.clientX, y: e.clientY });
      } else {
        ball.style.left = `${e.clientX}px`;
        ball.style.top = `${e.clientY}px`;
      }
    }, { passive: true });

    document.querySelectorAll('a, button, input, textarea').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        if (!el.hasAttribute('data-cursor')) ball.classList.add('is-hidden');
      });
      el.addEventListener('mouseleave', () => {
        ball.classList.remove('is-hidden');
      });
    });

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        const label = el.getAttribute('data-cursor') || '';
        if (ballLabel) ballLabel.textContent = label;
        ball.classList.remove('is-hidden');
        ball.classList.add('has-label');
      });
      el.addEventListener('mouseleave', () => {
        ball.classList.remove('has-label');
        if (ballLabel) ballLabel.textContent = '';
      });
    });
  }

  /* ==========================================
     VIEWPORT-BASED REVEALS (ONE OBSERVER)
     ========================================== */
  if (!prefersReducedMotion && hasGSAP) {
    const gsap = window.gsap;
    const revealTargets = Array.from(new Set(document.querySelectorAll(
      '.mc-section .js-split-text, .gsap-reveal-up, .gsap-reveal-left, .gsap-reveal-right, .gsap-quest-item, .gsap-stagger-cert, #bangabites-pipeline .mc-flow-node, .mc-stat-num[data-count]'
    )));

    const reveal = (el, index) => {
      if (el.classList.contains('mc-stat-num')) {
        const targetVal = parseInt(el.getAttribute('data-count'), 10);
        const suffix = el.getAttribute('data-suffix') || '';
        if (Number.isNaN(targetVal)) return;
        const counter = { value: 0 };
        gsap.to(counter, {
          value: targetVal,
          duration: 1.1,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = `${Math.round(counter.value)}${suffix}`; }
        });
        return;
      }

      const chars = el.classList.contains('js-split-text') ? el.querySelectorAll('.split-char') : null;
      if (chars && chars.length) {
        gsap.from(chars, {
          yPercent: 65,
          opacity: 0,
          duration: .45,
          stagger: .012,
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        });
        return;
      }

      const x = el.classList.contains('gsap-reveal-left') ? -18 : (el.classList.contains('gsap-reveal-right') ? 18 : 0);
      gsap.from(el, {
        x,
        y: x ? 0 : 18,
        opacity: 0,
        duration: .5,
        delay: el.classList.contains('gsap-stagger-cert') ? (index % 5) * .045 : 0,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });
    };

    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          reveal(entry.target, revealTargets.indexOf(entry.target));
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
      revealTargets.forEach((el) => revealObserver.observe(el));
    }

    const railsProgress = document.getElementById('rails-progress');
    if (railsProgress && hasScrollTrigger) {
      gsap.to(railsProgress, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '#quest-timeline',
          start: 'top 75%',
          end: 'bottom 70%',
          scrub: .6
        }
      });
    }
  }

  /* ==========================================
     SUBTLE WEB AUDIO SFX
     ========================================== */
  let sfxEnabled = true;
  let audioCtx = null;

  const getAudioContext = () => {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  };

  const playSFX = (type) => {
    if (!sfxEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === 'click') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.linearRampToValueAtTime(0.005, now + 0.045);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'chest') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.005, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    } catch (_) {
      // Audio context unavailable
    }
  };

  const sfxToggleBtn = document.getElementById('sfx-toggle');
  const sfxIcon = document.getElementById('sfx-icon');

  if (sfxToggleBtn) {
    sfxToggleBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      if (sfxIcon) {
        sfxIcon.className = sfxEnabled ? 'ri-volume-up-fill' : 'ri-volume-mute-fill';
      }
      playSFX('click');
    });
  }

  /* ==========================================
     TYPING ROLE ANIMATION
     ========================================== */
  const typingText = document.getElementById('typing-text');
  const roles = ['Aspiring Data Scientist', 'AI/ML Developer', 'Open Source Contributor', 'Problem Solver'];
  let roleIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let typingTimer = 0;
  let heroInView = !('IntersectionObserver' in window);
  let typingActive = false;

  if (typingText && !prefersReducedMotion) {
    const stopTyping = () => {
      typingActive = false;
      window.clearTimeout(typingTimer);
    };

    const typeEffect = () => {
      if (!typingActive || document.hidden || !heroInView) return;
      const currentRole = roles[roleIndex];
      if (isDeleting) {
        typingText.textContent = currentRole.substring(0, charIndex - 1);
        charIndex--;
      } else {
        typingText.textContent = currentRole.substring(0, charIndex + 1);
        charIndex++;
      }

      let speed = isDeleting ? 38 : 85;
      if (!isDeleting && charIndex === currentRole.length) {
        speed = 1800;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        speed = 380;
      }
      typingTimer = window.setTimeout(typeEffect, speed);
    };

    const startTyping = () => {
      if (typingActive || document.hidden || !heroInView) return;
      typingActive = true;
      typeEffect();
    };

    typingText.textContent = '';
    if ('IntersectionObserver' in window) {
      const roleObserver = new IntersectionObserver(([entry]) => {
        heroInView = entry.isIntersecting;
        if (heroInView) startTyping();
        else stopTyping();
      }, { threshold: .01 });
      roleObserver.observe(document.getElementById('home') || typingText);
    } else {
      startTyping();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTyping();
      else startTyping();
    });
  }

  /* ==========================================
     NAVBAR SCROLL SPY, ANCHOR SCROLL & MOBILE MENU
     ========================================== */
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.mc-nav-slot');
  const sections = document.querySelectorAll('main > section[id]');

  const updateActiveNav = () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 36);
    }

    let currentSection = 'home';
    sections.forEach((section) => {
      const top = section.offsetTop - 160;
      if (window.scrollY >= top) {
        currentSection = section.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentSection}`);
    });
  };

  let navUpdateFrame = 0;
  const scheduleActiveNavUpdate = () => {
    if (navUpdateFrame) return;
    navUpdateFrame = window.requestAnimationFrame(() => {
      navUpdateFrame = 0;
      updateActiveNav();
    });
  };

  window.addEventListener('scroll', scheduleActiveNavUpdate, { passive: true });
  updateActiveNav();

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      playSFX('click');
      const isOpen = navMenu.classList.toggle('active');
      navToggle.classList.toggle('active', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        playSFX('click');
        navToggle.classList.remove('active');
        navMenu.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ==========================================
     SKILLS INVENTORY — FILTER & INSPECTOR
     ========================================== */
  const invTabs = document.querySelectorAll('.mc-inv-tab');
  const skillItems = document.querySelectorAll('.mc-skill-item');
  const inspCat = document.getElementById('insp-cat');
  const inspTitle = document.getElementById('insp-title');
  const inspDesc = document.getElementById('insp-desc');
  const inspTools = document.getElementById('insp-tools');
  const inspApplied = document.getElementById('insp-applied');

  const selectSkillItem = (item) => {
    skillItems.forEach((el) => {
      const slot = el.querySelector('.mc-slot');
      if (slot) slot.classList.remove('selected');
    });

    const activeSlot = item.querySelector('.mc-slot');
    if (activeSlot) activeSlot.classList.add('selected');

    if (inspCat) inspCat.textContent = (item.getAttribute('data-category') || 'SKILL').toUpperCase();
    if (inspTitle) inspTitle.textContent = item.getAttribute('data-title') || '';
    if (inspDesc) inspDesc.textContent = item.getAttribute('data-desc') || '';
    if (inspTools) inspTools.textContent = item.getAttribute('data-tools') || '';

    if (inspApplied) {
      inspApplied.innerHTML = '';
      const appliedStr = item.getAttribute('data-applied') || '';
      appliedStr.split(',').map((s) => s.trim()).filter(Boolean).forEach((entry) => {
        const tag = document.createElement('span');
        tag.className = 'mc-tag mc-tag-grass';
        tag.textContent = entry;
        inspApplied.appendChild(tag);
      });
    }
  };

  skillItems.forEach((item) => {
    item.addEventListener('mouseenter', () => selectSkillItem(item));
    item.addEventListener('click', () => {
      playSFX('click');
      selectSkillItem(item);
    });
  });

  invTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      playSFX('click');
      const targetCat = tab.getAttribute('data-cat');

      invTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      let firstVisible = null;
      skillItems.forEach((item) => {
        const group = item.getAttribute('data-cat-group');
        const show = targetCat === 'all' || group === targetCat;
        item.style.display = show ? 'flex' : 'none';
        if (show && !firstVisible) firstVisible = item;
      });

      if (firstVisible) selectSkillItem(firstVisible);
    });
  });

  /* ==========================================
     PROJECT DETAILS MODAL SYSTEM
     ========================================== */
  const projectsData = {
    bangabites: {
      title: 'BangaBites',
      subtitle: 'Smart Restaurant Recommendation System for Bengaluru',
      desc: "BangaBites is a deployed content-based restaurant recommendation system focused on Bengaluru restaurants. It recommends restaurants similar to a user's selected restaurant using TF-IDF and Cosine Similarity, while also considering weighted rating, popularity, and budget compatibility.",
      pipeline: [
        { step: '01', name: 'Data Ingestion', desc: 'Zomato Bengaluru raw datasets, geo-coordinates, reviews & ratings' },
        { step: '02', name: 'Preprocessing', desc: 'Missing value cleaning, text normalization & price formatting in Pandas' },
        { step: '03', name: 'TF-IDF Vectorizer', desc: 'Transforms cuisines, dish liked & descriptions into feature matrix' },
        { step: '04', name: 'Cosine Similarity', desc: 'Computes similarity vector space with weighted rating scoring' },
        { step: '05', name: 'Flask REST API', desc: 'Lightweight microservice serving recommendation endpoints' },
        { step: '06', name: 'Render Cloud', desc: 'Live production deployment with HTTPS and responsive UI' }
      ],
      codeSnippet: {
        filename: 'recommender_engine.py',
        code: `# BangaBites: Content-Based Recommendation Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pandas as pd

def build_recommendation_matrix(df):
    """Generate TF-IDF word vectors on combined restaurant metadata."""
    df['soup'] = df['cuisines'] + ' ' + df['dish_liked'] + ' ' + df['rest_type']
    tfidf = TfidfVectorizer(stop_words='english', min_df=2)
    tfidf_matrix = tfidf.fit_transform(df['soup'].fillna(''))
    return tfidf, tfidf_matrix

def recommend_restaurants(name, df, tfidf_matrix, top_n=5, budget_max=None):
    """Compute cosine similarity and filter by user budget criteria."""
    idx = df[df['name'].str.lower() == name.lower()].index[0]
    sim_scores = list(enumerate(cosine_similarity(tfidf_matrix[idx], tfidf_matrix)[0]))
    sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)[1:top_n+1]
    indices = [i[0] for i in sim_scores]
    return df.iloc[indices][['name', 'cuisines', 'rate', 'approx_cost', 'url']]`
      },
      features: [
        'Content-based recommendations with TF-IDF & Cosine Similarity',
        'Weighted ratings, popularity & budget scoring algorithms',
        'Location filtering, minimum rating & max budget controls',
        'Zomato restaurant links & responsive web interface',
        'Cloud-deployed Flask REST API on Render'
      ],
      aiNote: 'AI-assisted development was used to accelerate frontend/UI implementation and Flask integration, while the recommendation logic, data processing, scoring system and overall project architecture were designed and integrated as part of the project.',
      tech: ['Python', 'Pandas', 'NumPy', 'Scikit-learn', 'TF-IDF', 'Cosine Similarity', 'Flask', 'HTML', 'CSS', 'JavaScript', 'Git', 'Render'],
      demo: 'https://bangabites.ankitpardeshi.xyz',
      github: 'https://github.com/Ankitpardeshiii/BangaBites'
    },
    behindthefeed: {
      title: 'Behind The Feed',
      subtitle: 'Instagram Data Analysis & User Engagement Project',
      desc: 'A hands-on Instagram data analysis project that collects, cleans, and analyzes raw user data to extract insights on engagement trends, posting frequency, and user behavior.',
      pipeline: [
        { step: '01', name: 'Data Extraction', desc: 'Instagram post metadata, impressions, reach, likes & comments' },
        { step: '02', name: 'Data Cleaning', desc: 'Outlier filtering, datetime parsing & null imputation in Pandas' },
        { step: '03', name: 'Engagement Metrics', desc: 'Computing normalized Engagement Rate: (Likes + Comments) / Followers' },
        { step: '04', name: 'Visual Analytics', desc: 'Heatmaps & distribution curves in Seaborn and Matplotlib' }
      ],
      codeSnippet: {
        filename: 'engagement_analysis.py',
        code: `# Behind The Feed: Instagram Engagement Pipeline
import pandas as pd

def analyze_engagement_trends(df):
    """Compute normalized engagement metrics across temporal post windows."""
    df['post_date'] = pd.to_datetime(df['timestamp'])
    df['hour'] = df['post_date'].dt.hour
    df['day_of_week'] = df['post_date'].dt.day_name()

    df['engagement_rate'] = (
        (df['likes'] + df['comments'] + df.get('saves', 0)) / df['impressions']
    ) * 100

    return df.pivot_table(
        index='day_of_week', columns='hour', values='engagement_rate', aggfunc='mean'
    )`
      },
      features: [
        'Data cleaning and exploratory analysis on social media datasets',
        'Engagement rate calculation and posting pattern analysis',
        'Visualization of follower growth and interaction metrics',
        'Clean Python data processing pipeline'
      ],
      aiNote: null,
      tech: ['Python', 'Pandas', 'Matplotlib', 'Seaborn'],
      demo: null,
      github: 'https://github.com/Ankitpardeshiii/Behind-the-feed'
    },
    friendtofeature: {
      title: 'Friend to Feature',
      subtitle: 'Social Network Link Prediction & Graph Analysis',
      desc: 'What connects people beyond friendships? From Friends to Features explores social links and shared interests to identify potential connections and page recommendations through data analysis and graph theory.',
      pipeline: [
        { step: '01', name: 'Graph Ingestion', desc: 'Node & edge list import from social user interaction records' },
        { step: '02', name: 'Network Modeling', desc: 'NetworkX graph structure with community clustering' },
        { step: '03', name: 'Similarity Scoring', desc: 'Jaccard coefficient, Adamic-Adar & preferential attachment' },
        { step: '04', name: 'Link Prediction', desc: 'Predictive classification of unseen edge probabilities' }
      ],
      codeSnippet: {
        filename: 'link_predictor.py',
        code: `# Friend to Feature: Graph Link Prediction
import networkx as nx

def predict_missing_links(graph, non_edges):
    """Compute topological link prediction scores using Jaccard Coefficient."""
    jaccard_scores = list(nx.jaccard_coefficient(graph, non_edges))
    adamic_scores = list(nx.adamic_adar_index(graph, non_edges))

    features = []
    for (u, v, j_score), (_, _, a_score) in zip(jaccard_scores, adamic_scores):
        features.append({
            'node_pair': (u, v),
            'jaccard': j_score,
            'adamic_adar': a_score,
            'preferential_attachment': graph.degree(u) * graph.degree(v)
        })
    return sorted(features, key=lambda x: x['jaccard'], reverse=True)`
      },
      features: [
        'Network graph construction with NetworkX',
        'Social link prediction using feature similarity metrics',
        'Recommendation scoring for shared interest clusters',
        'Data-driven visualization of graph nodes and edges'
      ],
      aiNote: null,
      tech: ['Scikit-Learn', 'NetworkX', 'Python', 'NumPy'],
      demo: null,
      github: 'https://github.com/Ankitpardeshiii/Friends-to-feature'
    },
    databeforedoors: {
      title: 'Data Before Doors',
      subtitle: 'Real-Time House Price Predictive Machine Learning Model',
      desc: 'A real-time house price prediction model using machine learning, incorporating regression models, feature selection, and validation algorithms for accurate property valuation.',
      pipeline: [
        { step: '01', name: 'Dataset Ingestion', desc: 'Property square footage, bedrooms, location & historical sales' },
        { step: '02', name: 'Feature Engineering', desc: 'Outlier clipping, IQR filtering & one-hot categorical encoding' },
        { step: '03', name: 'Model Pipeline', desc: 'StandardScaler + Ridge/Lasso Polynomial Regression' },
        { step: '04', name: 'Validation & Output', desc: 'K-Fold Cross Validation with RMSE and R² score metrics' }
      ],
      codeSnippet: {
        filename: 'valuation_pipeline.py',
        code: `# Data Before Doors: Predictive Valuation Pipeline
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, PolynomialFeatures
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error, r2_score

def build_price_predictor():
    """Construct scalable predictive regression pipeline."""
    return Pipeline([
        ('scaler', StandardScaler()),
        ('poly', PolynomialFeatures(degree=2, include_bias=False)),
        ('regressor', Ridge(alpha=10.0))
    ])

def evaluate_model(pipeline, X_train, X_test, y_train, y_test):
    pipeline.fit(X_train, y_train)
    predictions = pipeline.predict(X_test)
    rmse = mean_squared_error(y_test, predictions, squared=False)
    r2 = r2_score(y_test, predictions)
    return {'RMSE': round(rmse, 2), 'R2_Score': round(r2, 4)}`
      },
      features: [
        'Predictive regression pipeline with feature engineering',
        'Outlier detection & missing data imputation algorithms',
        'Model accuracy validation & hyperparameter evaluation',
        'Property valuation scoring based on location and specs'
      ],
      aiNote: null,
      tech: ['Python', 'Scikit-Learn', 'Regression', 'Pandas'],
      demo: null,
      github: 'https://github.com/Ankitpardeshiii/Data-Before-Doors'
    }
  };

  const modalBackdrop = document.getElementById('mc-modal-backdrop');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalTitle = document.getElementById('modal-project-title');
  const modalSubtitle = document.getElementById('modal-project-subtitle');
  const modalDesc = document.getElementById('modal-project-desc');
  const modalFeaturesList = document.getElementById('modal-features-list');
  const modalAiNote = document.getElementById('modal-ai-note');
  const modalAiNoteText = document.getElementById('modal-ai-note-text');
  const modalTechSlots = document.getElementById('modal-tech-slots');
  const modalDemoBtn = document.getElementById('modal-demo-btn');
  const modalGithubBtn = document.getElementById('modal-github-btn');
  const modalPipelineSection = document.getElementById('modal-pipeline-section');
  const modalPipelineFlow = document.getElementById('modal-pipeline-flow');
  const modalCodeSection = document.getElementById('modal-code-section');
  const modalCodeFilename = document.getElementById('modal-code-filename');
  const modalCodeContent = document.getElementById('modal-code-content');
  const modalCodeCopyBtn = document.getElementById('modal-code-copy-btn');

  const openModal = (projectId) => {
    const data = projectsData[projectId];
    if (!data || !modalBackdrop) return;

    playSFX('chest');
    document.body.classList.add('is-locked');

    modalTitle.textContent = data.title;
    modalSubtitle.textContent = data.subtitle;
    modalDesc.textContent = data.desc;

    if (modalPipelineSection && modalPipelineFlow) {
      if (data.pipeline && data.pipeline.length > 0) {
        modalPipelineSection.style.display = 'block';
        modalPipelineFlow.innerHTML = '';
        data.pipeline.forEach((p, idx) => {
          const item = document.createElement('div');
          item.className = 'mc-modal-pipe-item';
          item.innerHTML = `
            <span class="mc-modal-pipe-step">${p.step}</span>
            <div class="mc-modal-pipe-content">
              <span class="mc-modal-pipe-title">${p.name}</span>
              <span class="mc-modal-pipe-desc">${p.desc}</span>
            </div>
          `;
          modalPipelineFlow.appendChild(item);
          if (idx < data.pipeline.length - 1) {
            const arrow = document.createElement('div');
            arrow.className = 'mc-modal-pipe-arrow';
            arrow.textContent = '↓';
            modalPipelineFlow.appendChild(arrow);
          }
        });
      } else {
        modalPipelineSection.style.display = 'none';
      }
    }

    if (modalCodeSection && modalCodeContent) {
      if (data.codeSnippet) {
        modalCodeSection.style.display = 'block';
        if (modalCodeFilename) {
          modalCodeFilename.innerHTML = `<i class="ri-file-code-line"></i> ${data.codeSnippet.filename}`;
        }
        modalCodeContent.textContent = data.codeSnippet.code;

        if (modalCodeCopyBtn) {
          modalCodeCopyBtn.onclick = () => {
            navigator.clipboard.writeText(data.codeSnippet.code).then(() => {
              playSFX('click');
              modalCodeCopyBtn.innerHTML = '<i class="ri-check-line"></i> <span>COPIED</span>';
              setTimeout(() => {
                modalCodeCopyBtn.innerHTML = '<i class="ri-file-copy-line"></i> <span>COPY CODE</span>';
              }, 2000);
            });
          };
        }
      } else {
        modalCodeSection.style.display = 'none';
      }
    }

    modalFeaturesList.innerHTML = '';
    data.features.forEach((feat) => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="ri-checkbox-circle-fill"></i> ${feat}`;
      modalFeaturesList.appendChild(li);
    });

    if (data.aiNote) {
      modalAiNote.style.display = 'flex';
      modalAiNoteText.textContent = data.aiNote;
    } else {
      modalAiNote.style.display = 'none';
    }

    modalTechSlots.innerHTML = '';
    data.tech.forEach((t) => {
      const badge = document.createElement('span');
      badge.className = 'mc-tag mc-tag-grass';
      badge.textContent = t;
      modalTechSlots.appendChild(badge);
    });

    if (data.demo) {
      modalDemoBtn.style.display = 'inline-flex';
      modalDemoBtn.href = data.demo;
    } else {
      modalDemoBtn.style.display = 'none';
    }
    modalGithubBtn.href = data.github;

    modalBackdrop.classList.add('active');
  };

  const closeModal = () => {
    if (modalBackdrop && modalBackdrop.classList.contains('active')) {
      playSFX('click');
      modalBackdrop.classList.remove('active');
      document.body.classList.remove('is-locked');
    }
  };

  document.querySelectorAll('.mc-open-modal-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const projId = btn.getAttribute('data-project');
      if (projId) openModal(projId);
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  /* ==========================================
     CERTIFICATE LIGHTBOX MODAL
     ========================================== */
  const certLightbox = document.getElementById('cert-lightbox');
  const certLightboxImg = document.getElementById('cert-lightbox-img');
  const certLightboxTitle = document.getElementById('cert-lightbox-title');
  const certLightboxClose = document.getElementById('cert-lightbox-close');

  const closeCertLightbox = () => {
    if (certLightbox && certLightbox.classList.contains('active')) {
      playSFX('click');
      certLightbox.classList.remove('active');
      document.body.classList.remove('is-locked');
    }
  };

  document.querySelectorAll('.mc-cert-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const src = trigger.getAttribute('data-cert-src');
      const title = trigger.getAttribute('data-cert-title') || 'Certificate';
      if (!src || !certLightbox) return;

      playSFX('chest');
      if (certLightboxImg) {
        certLightboxImg.src = src;
        certLightboxImg.alt = title;
      }
      if (certLightboxTitle) certLightboxTitle.textContent = title;
      certLightbox.classList.add('active');
      document.body.classList.add('is-locked');
    });
  });

  if (certLightboxClose) certLightboxClose.addEventListener('click', closeCertLightbox);
  if (certLightbox) {
    certLightbox.addEventListener('click', (e) => {
      if (e.target === certLightbox) closeCertLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeCertLightbox();
    }
  });

  /* ==========================================
     CRAFTING TABLE INTERACTIVITY & CONTACT FORM
     ========================================== */
  const contactForm = document.getElementById('contactForm');
  const formFeedback = document.getElementById('form-feedback');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const messageInput = document.getElementById('message');
  const craftOutput = document.getElementById('craft-output');

  const updateCraftingGrid = () => {
    const states = {
      name: Boolean(nameInput && nameInput.value.trim().length > 0),
      email: Boolean(emailInput && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())),
      message: Boolean(messageInput && messageInput.value.trim().length >= 5)
    };

    Object.entries(states).forEach(([group, active]) => {
      document.querySelectorAll(`[data-craft-group="${group}"]`).forEach((cell) => {
        cell.classList.toggle('is-lit', active);
      });
    });

    if (craftOutput) {
      craftOutput.classList.toggle('is-ready', states.name && states.email && states.message);
    }
  };

  [nameInput, emailInput, messageInput].forEach((input) => {
    if (input) input.addEventListener('input', updateCraftingGrid);
  });

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const message = messageInput ? messageInput.value.trim() : '';
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !emailValid || message.length < 5) {
        if (formFeedback) {
          formFeedback.textContent = 'Please enter your name, a valid email address, and a brief message.';
          formFeedback.className = 'mc-form-feedback is-error';
        }
        return;
      }

      playSFX('click');
      const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
      const mailtoUrl = `mailto:ankitpardeshi2025@gmail.com?subject=${subject}&body=${body}`;

      if (formFeedback) {
        formFeedback.textContent = 'Opening your email client to send directly to ankitpardeshi2025@gmail.com.';
        formFeedback.className = 'mc-form-feedback is-success';
      }

      window.location.href = mailtoUrl;
    });
  }

  /* ==========================================
     CLIPBOARD COPY HANDLERS
     ========================================== */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const textToCopy = btn.getAttribute('data-copy');
      if (!textToCopy || !navigator.clipboard) return;

      navigator.clipboard.writeText(textToCopy).then(() => {
        playSFX('click');
        const span = btn.querySelector('span');
        const icon = btn.querySelector('i');
        const origText = span ? span.textContent : '';
        const origIcon = icon ? icon.className : '';

        if (span) span.textContent = 'Copied';
        if (icon) icon.className = 'ri-check-line';

        setTimeout(() => {
          if (span) span.textContent = origText;
          if (icon) icon.className = origIcon;
        }, 2000);
      });
    });
  });
});
