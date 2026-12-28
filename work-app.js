const {
  useState,
  useEffect,
  useRef,
  useCallback
} = React;
const {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform
} = window.Motion || window.FramerMotion;

// ─── SET TO true IF YOU WANT THE ADMIN BUTTON BACK ─────────────
const SHOW_ADMIN_BUTTON = false;
// ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'portfolio_work_data_v1';
function looksLikeImage(url = '') {
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url) || url.includes('images.unsplash.com');
}
function normalizeProject(p = {}) {
  const mediaUrl = p.mediaUrl !== undefined ? p.mediaUrl : p.videoUrl || '';
  const device = ['laptop', 'mobile', 'media'].includes(p.device) ? p.device : 'laptop';
  const mediaType = ['video', 'image'].includes(p.mediaType) ? p.mediaType : looksLikeImage(mediaUrl) ? 'image' : 'video';
  return {
    ...p,
    tags: Array.isArray(p.tags) ? p.tags : [],
    side: p.side === 'right' ? 'right' : 'left',
    device,
    mediaType,
    mediaUrl,
    videoUrl: mediaType === 'video' ? mediaUrl : '',
    poster: p.poster || ''
  };
}
const LEGACY_DOOR_COLORS = {
  '#1e2d4d': '#162E93',
  '#4a3545': '#670D2F',
  '#74846b': '#27391C',
  '#a0522d': '#830000',
  '#2563eb': '#162E93',
  '#8b5cf6': '#670D2F',
  '#a3e635': '#27391C',
  '#f97316': '#830000'
};
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.categories)) {
        return {
          ...parsed,
          story: Array.isArray(parsed.story) ? parsed.story : DEFAULT_STORY,
          categories: parsed.categories.map(c => ({
            ...c,
            color: LEGACY_DOOR_COLORS[(c.color || '').toLowerCase()] || c.color,
            projects: (c.projects || []).map(normalizeProject)
          }))
        };
      }
    }
  } catch (e) { }
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  sbPush(data);
}
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('portfolio_media', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('m');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const mediaOp = async (mode, fn) => {
  const db = await idb();
  return new Promise((ok, no) => {
    const t = db.transaction('m', mode);
    const q = fn(t.objectStore('m'));
    t.oncomplete = () => ok(q.result);
    t.onerror = t.onabort = () => no(t.error);
  });
};
function useMedia(src) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!src || !src.startsWith('idb:')) {
      setUrl(src || '');
      return;
    }
    let made,
      dead = false;
    mediaOp('readonly', s => s.get(src.slice(4))).then(b => {
      if (b && !dead) setUrl(made = URL.createObjectURL(b));
    });
    return () => {
      dead = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [src]);
  return url;
}
function Upload({
  label,
  accept,
  value,
  onChange,
  onFileMeta
}) {
  const url = useMedia(value);
  const [status, setStatus] = useState('');
  const [detectedType, setDetectedType] = useState('');
  const pick = e => {
    const file = e.target.files[0];
    if (!file) return;
    const kind = file.type.startsWith('image') ? 'image' : 'video';
    setDetectedType(kind);
    setStatus('Uploading...');
    sbUpload(file).then(url => {
      onChange(url, kind);
      if (onFileMeta) onFileMeta(kind, file.name);
      setStatus(`Uploaded ${kind}. Press Save to keep it.`);
    }).catch(err => setStatus('Upload failed: ' + err.message));
    e.target.value = '';
  };
  const showAsVideo = detectedType ? detectedType === 'video' : accept.startsWith('video') && !accept.includes('image');
  return /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-neutral-400 space-y-1.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-medium text-neutral-300"
  }, label), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: accept,
    onChange: pick,
    className: "text-[11px] text-neutral-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-white/10 file:bg-white/10 file:text-white file:font-medium hover:file:bg-white/20 file:cursor-pointer"
  }), value && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => {
      onChange('');
      setStatus('');
      setDetectedType('');
    },
    className: "px-2.5 py-1 rounded-md bg-red-500/15 text-[#ff5c5c] border border-red-500/30 hover:bg-red-500/25 font-medium shrink-0"
  }, "Remove")), status && /*#__PURE__*/React.createElement("div", {
    className: "text-[11px] text-neutral-400"
  }, status), url && (showAsVideo ? /*#__PURE__*/React.createElement("video", {
    src: url,
    muted: true,
    autoPlay: true,
    loop: true,
    playsInline: true,
    className: "h-24 rounded-lg bg-black border border-white/10"
  }) : /*#__PURE__*/React.createElement("img", {
    src: url,
    alt: "",
    className: "h-24 rounded-lg object-cover border border-white/10"
  })));
}
const moved = (list, i, d) => {
  const a = [...list],
    j = i + d;
  if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]];
  return a;
};

// ─── PAGES ─────────────────────────────────────────────────────
const PAGES = {
  web: 'web.html',
  app: 'app.html',
  uiux: 'uiux.html',
  graphic: 'graphic.html'
};
// doors added from Admin have no file of their own, so they share category.html
const pageFor = id => PAGES[id] || 'category.html?id=' + encodeURIComponent(id);
// leave the iframe on the home page and load the whole browser tab
const goTo = url => {
  window.top.location.href = url;
};

// ─── APP ───────────────────────────────────────────────────────
function App() {
  const [data, setData] = useState(loadData);
  // Which page is this? web.html etc. set window.PAGE_CATEGORY.
  const readRoute = () => {
    const id = window.PAGE_CATEGORY || new URLSearchParams(location.search).get('id');
    if (id) return {
      page: 'category',
      id
    };
    return location.hash === '#admin' ? {
      page: 'admin'
    } : {
      page: 'home'
    };
  };
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    // old links such as work.html#web still work
    const h = location.hash.slice(1);
    if (route.page === 'home' && h && h !== 'admin') goTo(pageFor(h));
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    const onStore = () => setData(loadData());
    addEventListener('hashchange', onHash);
    addEventListener('storage', onStore);
    return () => {
      removeEventListener('hashchange', onHash);
      removeEventListener('storage', onStore);
    };
  }, []);
  const [adminAuth, setAdminAuth] = useState(false);
  useEffect(() => {
    sbPull().then(ok => ok && setData(loadData()));
    sbClient.auth.getSession().then(({ data }) => data.session && setAdminAuth(true));
  }, []);
  const updateData = newData => {
    setData(newData);
    saveData(newData);
  };
  const navigate = r => {
    if (r.page === 'category') goTo(pageFor(r.id)); else if (r.page === 'admin') goTo('work.html#admin'); else goTo('index.html#works');
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen"
  }, /*#__PURE__*/React.createElement(AnimatePresence, {
    mode: "wait"
  }, route.page === 'home' && /*#__PURE__*/React.createElement(DoorWall, {
    key: "home",
    categories: data.categories,
    onEnter: id => navigate({
      page: 'category',
      id
    }),
    onAdmin: () => navigate({
      page: 'admin'
    })
  }), route.page === 'category' && /*#__PURE__*/React.createElement(CategoryPage, {
    key: 'cat-' + route.id,
    category: data.categories.find(c => c.id === route.id),
    allCategories: data.categories,
    onBack: () => navigate({
      page: 'home'
    }),
    onSwitch: id => navigate({
      page: 'category',
      id
    })
  }), route.page === 'admin' && /*#__PURE__*/React.createElement(AdminPage, {
    key: "admin",
    data: data,
    updateData: updateData,
    auth: adminAuth,
    setAuth: setAdminAuth,
    onExit: () => navigate({
      page: 'home'
    })
  })));
}

// ─── DOOR WALL ─────────────────────────────────────────────────
function DoorWall({
  categories,
  onEnter,
  onAdmin
}) {
  const [hovered, setHovered] = useState(null);
  const [opening, setOpening] = useState(null); // { id, idx, origin }
  const rootRef = useRef(null);
  const timerRef = useRef(null);
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  useEffect(() => {
    const reset = e => {
      if (e.persisted) setOpening(null);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const handleClick = (cat, idx, e) => {
    if (opening) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rootRect = rootRef.current?.getBoundingClientRect() || {
      left: 0,
      top: 0,
      width: window.innerWidth,
      height: window.innerHeight
    };
    const originX = rect.left - rootRect.left + rect.width / 2;
    const originY = rect.top - rootRect.top + rect.height * 0.48;
    setHovered(null);
    setOpening({
      id: cat.id,
      idx,
      origin: `${originX}px ${originY}px`
    });
    timerRef.current = setTimeout(() => {
      onEnter(cat.id);
    }, 980);
  };
  return /*#__PURE__*/React.createElement(motion.div, {
    ref: rootRef,
    initial: {
      opacity: 0
    },
    animate: {
      opacity: 1
    },
    exit: {
      opacity: 0
    },
    transition: {
      duration: opening ? 0.2 : 0.4
    },
    className: "min-h-screen relative overflow-hidden flex flex-col items-center",
    style: {
      background: 'linear-gradient(180deg, #08080a 0%, #0b0b10 55%, #101016 100%)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "pointer-events-none absolute inset-x-0 bottom-[10%] h-[55vh] z-0",
    style: {
      background: 'radial-gradient(ellipse 65% 55% at 50% 60%, rgba(255, 59, 59, 0.16) 0%, rgba(255, 42, 42, 0.06) 42%, transparent 75%)'
    }
  }), /*#__PURE__*/React.createElement(motion.div, {
    className: "w-full min-h-screen relative flex flex-col items-center will-change-transform z-10",
    style: {
      transformOrigin: opening ? opening.origin : '50% 50%'
    },
    animate: opening ? {
      scale: 3.8
    } : {
      scale: 1
    },
    transition: opening ? {
      delay: 0.22,
      duration: 0.78,
      ease: [0.55, 0.05, 0.25, 1]
    } : {
      duration: 0.4
    }
  }, /*#__PURE__*/React.createElement(motion.div, {
    className: "absolute top-0 right-[18%] z-20 pointer-events-none",
    animate: opening ? {
      opacity: 0,
      y: -24
    } : {
      opacity: 1,
      y: 0
    },
    transition: {
      duration: 0.35,
      ease: [0.22, 1, 0.36, 1]
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-[2px] h-40 bg-gradient-to-b from-[#d4a84f] to-[#6b5220] mx-auto opacity-80"
  }), /*#__PURE__*/React.createElement("div", {
    className: "w-4 h-5 rounded-b-full bg-gradient-to-b from-[#d4a84f] to-[#5a3e12] -mt-1 shadow-[0_6px_18px_rgba(255,59,59,0.2)]"
  })), /*#__PURE__*/React.createElement("div", {
    className: "absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#050507] to-[#0f0f15] border-t border-white/10"
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute bottom-16 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#ff3b3b]/40 to-transparent"
  }),

    // ─── ADMIN BUTTON (hidden unless SHOW_ADMIN_BUTTON is true) ───
    SHOW_ADMIN_BUTTON && /*#__PURE__*/React.createElement(motion.button, {
      onClick: onAdmin,
      animate: opening ? {
        opacity: 0,
        y: -12
      } : {
        opacity: 1,
        y: 0
      },
      transition: {
        duration: 0.25
      },
      className: "absolute top-5 left-5 z-30 px-4 py-2 rounded-full bg-white/5 backdrop-blur border border-white/15 text-xs font-medium text-white/80 hover:text-white hover:border-[#ff3b3b]/60 hover:bg-[#ff3b3b]/15 transition shadow-lg"
    }, "⚙ Admin"),
    // ───────────────────────────────────────────────────────────────

    /*#__PURE__*/
    React.createElement(motion.div, {
      className: "pt-12 pb-6 px-4 text-center relative z-10",
      animate: opening ? {
        opacity: 0,
        y: -28,
        filter: 'blur(6px)'
      } : {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)'
      },
      transition: {
        duration: 0.38,
        ease: [0.22, 1, 0.36, 1]
      }
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[38px] md:text-[54px] font-extrabold tracking-tight text-white leading-none"
    }, "Magic happens ", /*#__PURE__*/React.createElement("span", {
      className: "text-[#ff3b3b]"
    }, "behind the doors"))), React.createElement(DoorInfo, { categories }), React.createElement("div", {
      className: "door-row relative z-10 flex items-end justify-center gap-3 sm:gap-5 md:gap-9 lg:gap-12 px-3 pb-16 flex-1 w-full max-w-7xl"
    }, categories.map((cat, idx) => {
      const isHovered = hovered === cat.id;
      const isOpening = opening?.id === cat.id;
      const isOtherOpening = Boolean(opening && !isOpening);
      const isDimmed = hovered !== null && !opening && hovered !== cat.id;
      const distFromOpening = opening ? Math.abs(idx - opening.idx) : 0;
      const driftDir = opening ? idx < opening.idx ? -1 : 1 : 0;
      return /*#__PURE__*/React.createElement(motion.div, {
        key: cat.id,
        className: "relative flex flex-col items-center",
        animate: isOtherOpening ? {
          opacity: 0,
          scale: 0.86,
          x: driftDir * 36,
          filter: 'blur(4px)'
        } : {
          opacity: isDimmed ? 0.25 : 1,
          scale: isOpening ? 1.04 : 1,
          x: 0,
          filter: 'blur(0px)'
        },
        transition: isOtherOpening ? {
          delay: distFromOpening * 0.055,
          duration: 0.42,
          ease: [0.22, 1, 0.36, 1]
        } : isOpening ? {
          duration: 0.35,
          ease: [0.22, 1, 0.36, 1]
        } : {
          duration: 0.35,
          ease: 'easeOut'
        },
        style: {
          zIndex: isOpening ? 30 : isHovered ? 20 : 10
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute top-[22%] w-[240px] md:w-[300px] z-40 pointer-events-none",
        style: idx < categories.length / 2 ? {
          left: '106%'
        } : {
          right: '106%'
        }
      }, /*#__PURE__*/React.createElement(AnimatePresence, null, isHovered && !opening && /*#__PURE__*/React.createElement(motion.div, {
        initial: {
          opacity: 0,
          y: 20,
          filter: 'blur(8px)'
        },
        animate: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)'
        },
        exit: {
          opacity: 0,
          y: 10,
          filter: 'blur(6px)'
        },
        transition: {
          duration: 0.45,
          ease: [0.22, 1, 0.36, 1]
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-center"
      }, /*#__PURE__*/React.createElement(motion.h3, {
        initial: {
          opacity: 0,
          y: 12,
          filter: 'blur(6px)'
        },
        animate: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)'
        },
        transition: {
          delay: 0.05,
          duration: 0.4
        },
        className: "text-[26px] md:text-[30px] font-bold text-white tracking-tight"
      }, cat.hoverTitle), /*#__PURE__*/React.createElement(motion.p, {
        initial: {
          opacity: 0,
          y: 10,
          filter: 'blur(5px)'
        },
        animate: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)'
        },
        transition: {
          delay: 0.12,
          duration: 0.4
        },
        className: "text-[10px] md:text-[11px] font-semibold tracking-[0.18em] text-[#ff3b3b] mt-1.5"
      }, cat.tagline), /*#__PURE__*/React.createElement("div", {
        className: "mt-4 space-y-1.5 text-left inline-block"
      }, cat.checklist.map((item, i) => /*#__PURE__*/React.createElement(motion.div, {
        key: i,
        initial: {
          opacity: 0,
          x: -8,
          filter: 'blur(4px)'
        },
        animate: {
          opacity: 1,
          x: 0,
          filter: 'blur(0px)'
        },
        transition: {
          delay: 0.18 + i * 0.06,
          duration: 0.35
        },
        className: "flex items-center gap-2 text-[12px] text-neutral-300"
      }, /*#__PURE__*/React.createElement("span", {
        className: "w-4 h-4 rounded-full flex items-center justify-center text-[8px] text-white shrink-0 bg-[#ff3b3b]"
      }, "✓"), item))))))), /*#__PURE__*/React.createElement("div", {
        className: "door-panel relative cursor-pointer",
        style: {
          width: 'clamp(76px, 20vw, 225px)',
          height: 'clamp(310px, 42vw, 520px)',
          pointerEvents: opening ? 'none' : 'auto'
        },
        onMouseEnter: () => !opening && setHovered(cat.id),
        onMouseLeave: () => setHovered(null),
        onClick: e => handleClick(cat, idx, e)
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 rounded-t-[999px] rounded-b-none border-[7px] border-[#1f1f27]",
        style: {
          background: '#0c0c12',
          perspective: '1400px',
          boxShadow: `0 24px 64px rgba(0,0,0,0.88), 0 0 ${isHovered ? '46px' : '28px'} ${cat.color}${isHovered ? '99' : '55'}`
        }
      }, /*#__PURE__*/React.createElement(motion.div, {
        className: "absolute inset-[6px] rounded-t-[999px] rounded-b-none z-0",
        animate: {
          opacity: isOpening ? 1 : 0
        },
        transition: {
          delay: 0.18,
          duration: 0.5
        },
        style: {
          background: 'radial-gradient(circle at 50% 45%, rgba(255,59,59,0.22) 0%, #14141c 45%, #08080a 100%)'
        }
      }), /*#__PURE__*/React.createElement(motion.div, {
        className: "door-inner absolute inset-[6px] rounded-t-[999px] rounded-b-none overflow-hidden z-10 shadow-inner",
        animate: {
          rotateY: isOpening ? 82 : 0
        },
        transition: {
          duration: 0.62,
          ease: [0.22, 1, 0.36, 1]
        },
        style: {
          transformOrigin: 'left center',
          background: cat.color
        }
      }, cat.art && /*#__PURE__*/React.createElement(DoorArt, {
        src: cat.art
      }), /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 pointer-events-none",
        style: {
          background: 'linear-gradient(165deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 32%, rgba(0,0,0,0.08) 68%, rgba(0,0,0,0.34) 100%)'
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 opacity-20",
        style: {
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.38) 0px, rgba(0,0,0,0.38) 1px, transparent 1px, transparent 8px)'
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-3.5 rounded-t-[999px] rounded-b-none border border-white/25"
      }), /*#__PURE__*/React.createElement("div", {
        className: "absolute top-[28%] left-1/2 -translate-x-1/2 w-[78%] py-2.5 rounded-sm shadow-[0_6px_18px_rgba(0,0,0,0.45)]",
        style: {
          background: 'linear-gradient(135deg, #fbe29a 0%, #e0b24c 50%, #b88728 100%)',
          border: '1px solid #fff3c4'
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-center text-[8px] md:text-[11px] font-extrabold tracking-[0.12em] text-[#2b1a04] whitespace-pre-line leading-tight"
      }, cat.doorLabel)), /*#__PURE__*/React.createElement("div", {
        className: "absolute bottom-[28%] right-[10%] flex flex-col items-center"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-8 md:w-10 h-2 md:h-2.5 rounded-full shadow-md",
        style: {
          background: 'linear-gradient(135deg, #fbe29a, #b88728)'
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "w-1.5 h-3.5 rounded-b-full mt-0.5",
        style: {
          background: '#9c6f1d'
        }
      })), /*#__PURE__*/React.createElement("div", {
        className: "absolute bottom-[20%] right-[17%] w-2.5 md:w-3 h-3.5 md:h-4 rounded-full border border-[#fbe29a]/70",
        style: {
          background: '#3a2607'
        }
      }))), /*#__PURE__*/React.createElement(AnimatePresence, null, isHovered && !opening && /*#__PURE__*/React.createElement(motion.div, {
        initial: {
          opacity: 0,
          y: 6
        },
        animate: {
          opacity: 1,
          y: 0
        },
        exit: {
          opacity: 0,
          y: 4
        },
        transition: {
          duration: 0.3
        },
        className: "absolute bottom-[32%] -left-3 md:-left-4 z-30 px-3.5 py-1.5 rounded-full bg-[#ff2a2a] text-white text-[11px] font-semibold whitespace-nowrap shadow-[0_8px_24px_rgba(255,42,42,0.45)] pointer-events-none"
      }, "Click to enter"))));
    }))), /*#__PURE__*/React.createElement(AnimatePresence, null, opening && /*#__PURE__*/React.createElement(motion.div, {
      className: "fixed inset-0 z-50 pointer-events-none",
      initial: {
        opacity: 0
      },
      animate: {
        opacity: 1
      },
      transition: {
        delay: 0.54,
        duration: 0.42,
        ease: [0.22, 1, 0.36, 1]
      },
      style: {
        background: 'linear-gradient(180deg, #08080a 0%, #101016 100%)'
      }
    })));
}
function DoorArt({
  src
}) {
  const url = useMedia(src);
  return url ? /*#__PURE__*/React.createElement("img", {
    src: url,
    alt: "",
    className: "absolute inset-0 w-full h-full object-cover"
  }) : null;
}

// ─── CATEGORY PAGE (Reels-style vertical stack) ──────────────
// Phone only: name and tagline of the door in the middle, plus dots.
function DoorInfo({ categories }) {
  const h = React.createElement;
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const offset = (row, door) => {
    const a = door.getBoundingClientRect(), b = row.getBoundingClientRect();
    return a.left + a.width / 2 - (b.left + b.width / 2);
  };
  useEffect(() => {
    const row = ref.current.nextElementSibling;
    const update = () => {
      const distances = [...row.children].map(door => Math.abs(offset(row, door)));
      setIndex(distances.indexOf(Math.min(...distances)));
    };
    row.addEventListener('scroll', update, { passive: true });
    return () => row.removeEventListener('scroll', update);
  }, []);
  const show = n => {
    const row = ref.current.nextElementSibling;
    row.scrollBy({ left: offset(row, row.children[n]), behavior: 'smooth' });
  };
  const cat = categories[index] || categories[0];
  return h('div', { ref, className: 'door-info' },
    cat && h('h2', null, cat.hoverTitle),
    cat && h('p', null, cat.tagline.replace(/_/g, ' ')),
    h('div', { className: 'door-dots' }, categories.map((c, n) => h('button', {
      key: c.id, type: 'button', 'aria-label': c.hoverTitle,
      className: n === index ? 'on' : '', onClick: () => show(n)
    }))));
}

function CategoryPage({
  category,
  allCategories,
  onBack,
  onSwitch
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const wheelLockRef = useRef(false);
  const wheelTimerRef = useRef(null);
  const projects = (category?.projects || []).map(normalizeProject);
  useEffect(() => {
    setActiveIdx(0);
  }, [category?.id]);
  const next = useCallback(() => {
    setActiveIdx(i => Math.min(i + 1, Math.max(projects.length - 1, 0)));
  }, [projects.length]);
  const prev = useCallback(() => {
    setActiveIdx(i => Math.max(i - 1, 0));
  }, []);

  // Keyboard Up/Down reels navigation
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);
  useEffect(() => {
    return () => {
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, []);

  // Wheel scroll reels navigation (throttled: one flick = one card)
  const handleWheel = e => {
    if (Math.abs(e.deltaY) < 20 || projects.length <= 1) return;
    e.preventDefault();
    if (wheelLockRef.current) return;
    wheelLockRef.current = true;
    if (e.deltaY > 0) next(); else prev();
    wheelTimerRef.current = setTimeout(() => {
      wheelLockRef.current = false;
    }, 520);
  };
  if (!category) {
    return /*#__PURE__*/React.createElement("div", {
      className: "min-h-screen flex items-center justify-center bg-[#08080a] text-white"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: onBack,
      className: "px-6 py-3 rounded-full bg-[#ff3b3b] text-white font-semibold hover:bg-[#e02e2e] transition"
    }, "Back to doors"));
  }
  return /*#__PURE__*/React.createElement(motion.div, {
    initial: {
      opacity: 0
    },
    animate: {
      opacity: 1
    },
    exit: {
      opacity: 0
    },
    transition: {
      duration: 0.4
    },
    onWheel: handleWheel,
    className: "h-screen overflow-hidden relative flex flex-col",
    style: {
      background: 'linear-gradient(180deg, #08080a 0%, #101016 100%)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "pointer-events-none absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full opacity-20 z-0",
    style: {
      background: 'radial-gradient(circle, rgba(255,59,59,0.5) 0%, transparent 70%)'
    }
  }), /*#__PURE__*/React.createElement(motion.nav, {
    initial: {
      opacity: 0,
      y: -12
    },
    animate: {
      opacity: 1,
      y: 0
    },
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1]
    },
    className: "cat-nav relative z-30 flex flex-wrap items-center gap-x-4 gap-y-1 px-6 md:px-14 py-4 text-[13px] text-neutral-400 shrink-0",
    onClick: e => { if (e.target.closest("button:not(.menu-dots)")) e.currentTarget.classList.remove("open"); }
  }, React.createElement("button", {
    type: "button",
    className: "menu-dots",
    "aria-label": "Menu",
    onClick: e => e.currentTarget.parentElement.classList.toggle("open")
  }, "☰ Menu"), /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    className: "hover:text-white transition font-medium"
  }, "Home"), /*#__PURE__*/React.createElement("span", {
    className: "text-neutral-700"
  }, "·"), allCategories.map((c, idx) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: c.id
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => onSwitch(c.id),
    className: `hover:text-white transition ${c.id === category.id ? 'text-white font-semibold underline decoration-[#ff3b3b] decoration-2 underline-offset-4' : ''}`
  }, c.hoverTitle), idx < allCategories.length - 1 && /*#__PURE__*/React.createElement("span", {
    className: "text-neutral-700"
  }, "·")))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 md:px-14 pt-1 pb-3 relative z-10 shrink-0 flex flex-col md:flex-row md:items-end md:justify-between gap-2"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(motion.h1, {
    initial: {
      opacity: 0,
      y: 24,
      scale: 0.92,
      filter: 'blur(10px)'
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)'
    },
    transition: {
      delay: 0.08,
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1]
    },
    style: {
      transformOrigin: 'left center'
    },
    className: "text-[40px] sm:text-[52px] md:text-[68px] font-extrabold tracking-tight text-white leading-[0.95]"
  }, category.hoverTitle), /*#__PURE__*/React.createElement(motion.p, {
    initial: {
      opacity: 0,
      y: 14,
      scale: 0.96,
      filter: 'blur(4px)'
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)'
    },
    transition: {
      delay: 0.2,
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1]
    },
    style: {
      transformOrigin: 'left center'
    },
    className: "mt-2 text-neutral-400 text-[13px] md:text-[14px] max-w-xl"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[#ff3b3b] font-semibold"
  }, category.tagline.replace(/_/g, ' ')), " — designed and built end to end, from the first screen to the small interactions that make it feel at home.")), /*#__PURE__*/React.createElement("div", {
    className: "hidden md:flex items-center gap-2 text-[11px] font-medium text-neutral-500 uppercase tracking-[0.14em] pb-1"
  }, /*#__PURE__*/React.createElement("span", null, "Scroll or swipe ↑↓"))), /*#__PURE__*/React.createElement(motion.div, {
    initial: {
      opacity: 0,
      y: 28,
      scale: 0.92
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1
    },
    transition: {
      delay: 0.26,
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1]
    },
    className: "relative flex-1 px-4 sm:px-8 md:px-14 pb-16 md:pb-8 flex items-center justify-center min-h-0"
  }, projects.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "text-center text-neutral-400 text-sm"
  }, "No projects yet in ", category.hoverTitle, ". Add one from the Admin panel.") : /*#__PURE__*/React.createElement("div", {
    className: "card-stack relative w-full max-w-[1160px] h-full max-h-[620px] flex items-center justify-center md:pr-16"
  }, projects.map((proj, idx) => {
    const offset = idx - activeIdx;
    const isActive = offset === 0;
    const isPast = offset < 0;

    // Reels-style vertical depth stack:
    // - Past cards slide upward, shrink slightly, tilt & fade away
    // - Upcoming cards peek underneath stacked vertically
    const targetY = isActive ? 0 : isPast ? -Math.min(Math.abs(offset), 2) * 185 - 120 : Math.min(offset, 2) * 44;
    const targetScale = isActive ? 1 : isPast ? 0.9 - Math.min(Math.abs(offset), 2) * 0.04 : 0.95 - Math.min(offset, 2) * 0.045;
    const targetOpacity = Math.abs(offset) > 2 ? 0 : isActive ? 1 : isPast ? Math.max(0, 0.22 - (Math.abs(offset) - 1) * 0.22) : Math.max(0, 0.58 - (offset - 1) * 0.24);
    const targetRotateX = isActive ? 0 : isPast ? 10 : -4;
    return /*#__PURE__*/React.createElement(motion.div, {
      key: proj.id,
      className: "card-3d absolute inset-0 flex items-center justify-center",
      initial: false,
      animate: {
        y: targetY,
        scale: targetScale,
        opacity: targetOpacity,
        rotateX: targetRotateX,
        zIndex: isPast ? 1 : projects.length + 5 - offset
      },
      transition: {
        duration: 0.55,
        ease: [0.22, 1, 0.36, 1]
      },
      drag: isActive && projects.length > 1 ? 'y' : false,
      dragConstraints: {
        top: 0,
        bottom: 0
      },
      dragElastic: 0.22,
      onDragEnd: (e, info) => {
        if (info.offset.y < -70 || info.velocity.y < -450) next(); else if (info.offset.y > 70 || info.velocity.y > 450) prev();
      },
      style: {
        cursor: isActive && projects.length > 1 ? 'grab' : 'default',
        pointerEvents: isActive ? 'auto' : 'none'
      },
      whileDrag: {
        cursor: 'grabbing',
        scale: 0.985
      }
    }, /*#__PURE__*/React.createElement(ProjectCard, {
      project: proj,
      active: isActive,
      color: category.color
    }));
  })), /*#__PURE__*/React.createElement("div", {
    className: "fixed right-4 md:right-7 bottom-20 md:bottom-auto md:top-1/2 md:-translate-y-1/2 flex flex-col items-center gap-3 z-50"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: prev,
    disabled: activeIdx === 0 || projects.length === 0,
    "aria-label": "Previous project",
    className: "w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/10 backdrop-blur border border-white/15 flex items-center justify-center text-white hover:bg-[#ff3b3b] hover:border-[#ff3b3b] transition disabled:opacity-25 shadow-lg text-base font-medium"
  }, "↑"), projects.length > 0 && projects.length <= 10 && /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col items-center gap-1.5 py-1"
  }, projects.map((p, i) => /*#__PURE__*/React.createElement("button", {
    key: p.id,
    onClick: () => setActiveIdx(i),
    "aria-label": `Go to project ${i + 1}`,
    className: "rounded-full transition-all duration-300",
    style: {
      width: i === activeIdx ? '8px' : '6px',
      height: i === activeIdx ? '22px' : '6px',
      background: i === activeIdx ? '#ff3b3b' : 'rgba(255,255,255,0.2)'
    }
  }))), /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] text-neutral-400 font-semibold tabular-nums"
  }, projects.length > 0 ? `${activeIdx + 1}/${projects.length}` : '0/0'), /*#__PURE__*/React.createElement("button", {
    onClick: next,
    disabled: projects.length === 0 || activeIdx >= projects.length - 1,
    "aria-label": "Next project",
    className: "w-10 h-10 md:w-11 md:h-11 rounded-full bg-white/10 backdrop-blur border border-white/15 flex items-center justify-center text-white hover:bg-[#ff3b3b] hover:border-[#ff3b3b] transition disabled:opacity-25 shadow-lg text-base font-medium"
  }, "↓"))), /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    className: "fixed bottom-5 left-5 z-50 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur border border-white/15 text-[13px] font-medium text-white hover:bg-[#ff3b3b] hover:border-[#ff3b3b] transition shadow-lg flex items-center gap-2"
  }, "← Back to the doors"));
}

// ─── DEVICE / MEDIA RENDERER ───────────────────────────────────
function MediaScreen({
  src,
  poster,
  mediaType,
  active,
  className = 'w-full h-full object-cover'
}) {
  const videoRef = useRef(null);
  const resolvedSrc = useMedia(src);
  const resolvedPoster = useMedia(poster);
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) el.play().catch(() => { }); else el.pause();
  }, [active, resolvedSrc, mediaType]);
  if (!resolvedSrc) {
    if (resolvedPoster) {
      return /*#__PURE__*/React.createElement("img", {
        src: resolvedPoster,
        alt: "",
        className: className
      });
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full flex flex-col items-center justify-center text-neutral-500 text-xs gap-1 bg-neutral-900"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-base opacity-60"
    }, mediaType === 'image' ? '🖼' : '🎬'), /*#__PURE__*/React.createElement("span", null, "No ", mediaType === 'image' ? 'image' : 'video', " added"));
  }
  if (mediaType === 'image') {
    return /*#__PURE__*/React.createElement("img", {
      src: resolvedSrc,
      alt: "",
      draggable: false,
      className: className
    });
  }
  return /*#__PURE__*/React.createElement("video", {
    ref: videoRef,
    src: resolvedSrc,
    poster: resolvedPoster,
    autoPlay: active,
    loop: true,
    muted: true,
    playsInline: true,
    className: className
  });
}
function DeviceMockup({
  device,
  mediaType,
  mediaUrl,
  poster,
  active,
  compact = false
}) {
  if (device === 'mobile') {
    return /*#__PURE__*/React.createElement("div", {
      className: `relative mx-auto ${compact ? 'w-[120px]' : 'w-[195px] sm:w-[225px] md:w-[260px]'}`
    }, !compact && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "absolute -left-[3px] top-[20%] w-[3px] h-7 bg-[#2d2d2f] rounded-l-sm"
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute -left-[3px] top-[31%] w-[3px] h-11 bg-[#2d2d2f] rounded-l-sm"
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute -right-[3px] top-[26%] w-[3px] h-14 bg-[#2d2d2f] rounded-r-sm"
    })), /*#__PURE__*/React.createElement("div", {
      className: `relative ${compact ? 'rounded-[1.4rem] p-[5px]' : 'rounded-[2.4rem] p-[9px]'} bg-[#121214] shadow-[0_24px_60px_rgba(0,0,0,0.32)] border border-[#3a3a3d]`
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute ${compact ? 'top-[10px] w-10 h-2.5' : 'top-[16px] w-[72px] h-[20px]'} left-1/2 -translate-x-1/2 bg-black rounded-full z-20`
    }), /*#__PURE__*/React.createElement("div", {
      className: `${compact ? 'rounded-[1.1rem]' : 'rounded-[1.9rem]'} overflow-hidden bg-black aspect-[9/19]`
    }, /*#__PURE__*/React.createElement(MediaScreen, {
      src: mediaUrl,
      poster: poster,
      mediaType: mediaType,
      active: active
    }))));
  }
  if (device === 'media') {
    return /*#__PURE__*/React.createElement("div", {
      className: `relative w-full ${compact ? 'rounded-lg' : 'rounded-2xl'} overflow-hidden bg-black shadow-[0_20px_50px_rgba(0,0,0,0.22)] border border-black/10 aspect-[16/10]`
    }, /*#__PURE__*/React.createElement(MediaScreen, {
      src: mediaUrl,
      poster: poster,
      mediaType: mediaType,
      active: active
    }));
  }

  // Default: Laptop mockup
  return /*#__PURE__*/React.createElement("div", {
    className: "relative w-full"
  }, /*#__PURE__*/React.createElement("div", {
    className: `relative ${compact ? 'rounded-t-md p-1' : 'rounded-t-2xl p-2.5 md:p-3'} bg-[#18181b] shadow-[0_24px_60px_rgba(0,0,0,0.28)] border border-[#38383c]`
  }, !compact && /*#__PURE__*/React.createElement("div", {
    className: "absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#3a3a40]"
  }), /*#__PURE__*/React.createElement("div", {
    className: `${compact ? 'rounded-sm' : 'rounded-lg'} overflow-hidden bg-black aspect-video`
  }, /*#__PURE__*/React.createElement(MediaScreen, {
    src: mediaUrl,
    poster: poster,
    mediaType: mediaType,
    active: active
  }))), /*#__PURE__*/React.createElement("div", {
    className: `relative ${compact ? 'h-1.5 mx-[-5%] rounded-b-md' : 'h-3.5 md:h-4 mx-[-5%] rounded-b-2xl'} bg-gradient-to-b from-[#d8d8dc] via-[#bababf] to-[#8f8f95] shadow-lg`
  }, /*#__PURE__*/React.createElement("div", {
    className: `absolute top-0 left-1/2 -translate-x-1/2 ${compact ? 'w-8 h-0.5' : 'w-16 md:w-24 h-1.5'} bg-[#8f8f95]/70 rounded-b-full`
  })));
}

// ─── PROJECT CARD (Larger Hero Showcase) ───────────────────────
// Left/right slider: the main media first, then the extra images.
function MediaSlider({ p, active }) {
  const h = React.createElement;
  const slides = [p.mediaUrl && { url: p.mediaUrl, type: p.mediaType }, ...(p.gallery || []).map(url => ({ url, type: 'image' }))].filter(Boolean);
  const [index, setIndex] = useState(0);
  const startX = useRef(null);
  const i = slides.length ? index % slides.length : 0;
  const slide = slides[i] || { url: '', type: p.mediaType };
  const go = d => setIndex((i + d + slides.length) % slides.length);
  const many = slides.length > 1;
  const arrow = (d, side, label) => h('button', {
    type: 'button', 'aria-label': d < 0 ? 'Previous image' : 'Next image',
    onClick: e => { e.stopPropagation(); go(d); },
    className: `absolute ${side} top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-black/70 border border-white/20 text-white text-lg hover:bg-[#ff3b3b]`
  }, label);
  return h('div', {
    className: 'relative w-full',
    style: many ? { touchAction: 'none' } : undefined,
    onPointerDown: e => { if (many) { e.stopPropagation(); startX.current = e.clientX; } },
    onPointerUp: e => {
      const moved = startX.current === null ? 0 : e.clientX - startX.current;
      startX.current = null;
      if (Math.abs(moved) > 40) go(moved < 0 ? 1 : -1);
    }
  },
    h(DeviceMockup, { device: p.device, mediaType: slide.type, mediaUrl: slide.url, poster: p.poster, active }),
    many && arrow(-1, 'left-1', '‹'),
    many && arrow(1, 'right-1', '›'),
    many && h('div', { className: 'mt-3 text-center text-xs text-neutral-400' }, `${i + 1} / ${slides.length}`));
}

function GalleryInput({ images, onAdd, onRemove }) {
  const h = React.createElement;
  const [status, setStatus] = useState('');
  const pick = async e => {
    const input = e.target;
    const files = [...input.files];
    input.value = '';
    try {
      for (let n = 0; n < files.length; n++) {
        setStatus(`Uploading ${n + 1} of ${files.length}...`);
        onAdd(await sbUpload(files[n]));
      }
      setStatus('Uploaded. Press Save Project to keep them.');
    } catch (err) {
      setStatus('Upload failed: ' + err.message);
    }
  };
  return h('div', { className: 'text-xs text-neutral-400 space-y-2' },
    h('div', { className: 'font-medium text-neutral-300' }, 'Slider images (select several)'),
    h('input', { type: 'file', accept: 'image/*', multiple: true, onChange: pick }),
    h('div', null, status),
    h('div', { className: 'flex flex-wrap gap-2' }, images.map((url, n) => h('div', { key: url + n, className: 'relative' },
      h('img', { src: url, alt: '', className: 'w-20 h-14 object-cover rounded-md border border-white/15' }),
      h('button', { type: 'button', 'aria-label': 'Remove image', onClick: () => onRemove(n), className: 'absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#ff3b3b] text-white' }, '×')))));
}

function ProjectCard({
  project,
  active,
  color
}) {
  const p = normalizeProject(project);
  const mediaOnLeft = p.side === 'left';
  const isMobile = p.device === 'mobile';
  const deviceBadge = p.device === 'mobile' ? 'Mobile App' : p.device === 'media' ? p.mediaType === 'image' ? 'Visual' : 'Media Loop' : 'Laptop';
  return /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-[1140px] bg-[#111116] rounded-3xl shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden border border-white/10 select-none"
  }, /*#__PURE__*/React.createElement("div", {
    className: `flex flex-col ${mediaOnLeft ? 'md:flex-row' : 'md:flex-row-reverse'} items-center gap-6 md:gap-10 p-5 sm:p-7 md:p-10 min-h-[420px] md:min-h-[540px]`
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-full ${isMobile ? 'md:w-[42%]' : 'md:w-[60%]'} shrink-0 flex items-center justify-center`
  }, React.createElement(MediaSlider, { key: p.id, p, active })), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 text-left w-full"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center flex-wrap gap-2 mb-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm",
    style: {
      background: color
    }
  }, (p.title || 'P').charAt(0)), /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] font-semibold tracking-[0.16em] text-[#ff3b3b] uppercase"
  }, p.tags[0] || 'Project'), /*#__PURE__*/React.createElement("span", {
    className: "px-2.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-[10px] font-medium text-neutral-300"
  }, deviceBadge)), /*#__PURE__*/React.createElement("h2", {
    className: "text-[28px] sm:text-[34px] md:text-[42px] font-bold text-white leading-[1.08] tracking-tight"
  }, p.title), /*#__PURE__*/React.createElement("p", {
    className: "text-[14px] md:text-[15px] text-neutral-300 mt-1.5 font-medium"
  }, p.subtitle), /*#__PURE__*/React.createElement("p", {
    className: "text-[13px] md:text-[14px] text-neutral-400 mt-4 leading-relaxed"
  }, p.desc), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mt-6"
  }, p.tags.map((tag, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: "px-3.5 py-1.5 rounded-full bg-[#ff3b3b]/15 border border-[#ff3b3b]/35 text-[11px] font-semibold text-[#ff6b6b]"
  }, tag))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-3 mt-6"
  }, [['liveUrl', 'Visit Website ↗', 'bg-[#ff3b3b] text-white'], ['docUrl', 'View Doc ↗', 'bg-white/10 text-white border border-white/20']].map(([key, label, style]) => {
    const url = (p[key] || '').trim();
    return url && React.createElement("a", {
      key,
      href: /^https?:\/\//i.test(url) ? url : 'https://' + url,
      target: "_blank",
      rel: "noopener noreferrer",
      onClick: e => e.stopPropagation(),
      className: "px-5 py-2.5 rounded-lg text-sm font-semibold hover:opacity-80 " + style
    }, label);
  })))));
}

// ─── ADMIN PAGE ────────────────────────────────────────────────
function AdminPage({
  data,
  updateData,
  auth,
  setAuth,
  onExit
}) {
  const [tab, setTab] = useState('categories');
  const [selectedCat, setSelectedCat] = useState(data.categories[0]?.id || null);
  const [editingCat, setEditingCat] = useState(null);
  const [editingProj, setEditingProj] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const login = async () => {
    const { error } = await sbClient.auth.signInWithPassword({ email: SB_ADMIN_EMAIL, password });
    if (error) return setError(error.message);
    setError('');
    setAuth(true);
  };
  if (!auth) {
    return /*#__PURE__*/React.createElement("div", {
      className: "min-h-screen flex items-center justify-center p-4",
      style: {
        background: 'linear-gradient(180deg, #08080a 0%, #101016 100%)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-[#111116] border border-white/10 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.8)] p-8 w-full max-w-sm"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-xl font-bold text-white mb-1"
    }, "Admin Access"), /*#__PURE__*/React.createElement("p", {
      className: "text-xs text-neutral-400 mb-5"
    }, "Enter password to manage your portfolio."), /*#__PURE__*/React.createElement("input", {
      type: "password",
      value: password,
      onChange: e => setPassword(e.target.value),
      onKeyDown: e => {
        if (e.key === 'Enter') {
          login();
        }
      },
      placeholder: "Password",
      className: "w-full px-4 py-2.5 rounded-lg bg-[#0b0b10] border border-white/15 text-white placeholder-neutral-500 text-sm mb-3 focus:border-[#ff3b3b]"
    }), error && /*#__PURE__*/React.createElement("p", {
      className: "text-xs text-[#ff5c5c] mb-3"
    }, error), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        login();
      },
      className: "w-full py-2.5 rounded-lg bg-[#ff3b3b] text-white text-sm font-semibold hover:bg-[#e02e2e] transition shadow-lg"
    }, "Enter"), /*#__PURE__*/React.createElement("button", {
      onClick: onExit,
      className: "w-full mt-3 text-xs text-neutral-400 hover:text-white transition"
    }, "← Back to site")));
  }
  const currentCat = data.categories.find(c => c.id === selectedCat) || data.categories[0];
  const saveCategory = cat => {
    const updated = data.categories.map(c => c.id === cat.id ? cat : c);
    updateData({
      ...data,
      categories: updated
    });
    setEditingCat(null);
  };
  const addCategory = () => {
    const id = 'cat-' + Date.now();
    const newCat = {
      id,
      title: 'New Category',
      doorLabel: 'NEW\nCATEGORY',
      color: '#555555',
      hoverTitle: 'New Category',
      tagline: 'TAGLINE HERE',
      checklist: ['Item 1', 'Item 2'],
      projects: []
    };
    updateData({
      ...data,
      categories: [...data.categories, newCat]
    });
    setSelectedCat(id);
    setEditingCat(newCat);
  };
  const deleteCategory = id => {
    if (data.categories.length <= 1) return;
    const updated = data.categories.filter(c => c.id !== id);
    updateData({
      ...data,
      categories: updated
    });
    if (selectedCat === id) setSelectedCat(updated[0].id);
  };
  const saveProject = proj => {
    const updated = data.categories.map(c => {
      if (c.id !== currentCat.id) return c;
      const exists = c.projects.find(p => p.id === proj.id);
      return {
        ...c,
        projects: exists ? c.projects.map(p => p.id === proj.id ? proj : p) : [...c.projects, proj]
      };
    });
    updateData({
      ...data,
      categories: updated
    });
    setEditingProj(null);
  };
  const addProject = () => {
    const newProj = {
      id: 'proj-' + Date.now(),
      title: 'New Project',
      subtitle: 'Short subtitle',
      desc: 'Project description here.',
      tags: ['Tag'],
      side: Math.random() > 0.5 ? 'left' : 'right',
      device: 'laptop',
      mediaType: 'video',
      mediaUrl: '',
      videoUrl: '',
      poster: ''
    };
    setEditingProj(newProj);
  };
  const deleteProject = projId => {
    const updated = data.categories.map(c => {
      if (c.id !== currentCat.id) return c;
      return {
        ...c,
        projects: c.projects.filter(p => p.id !== projId)
      };
    });
    updateData({
      ...data,
      categories: updated
    });
  };
  const resetDemoData = () => {
    if (window.confirm('Reset all categories, projects and story back to the default demo data (laptop, mobile, image & video examples)?')) {
      const fresh = JSON.parse(JSON.stringify(DEFAULT_DATA));
      updateData(fresh);
      setSelectedCat(fresh.categories[0]?.id || null);
    }
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen text-white",
    style: {
      background: 'linear-gradient(180deg, #08080a 0%, #101016 100%)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-[#111116]/95 backdrop-blur border-b border-white/10 px-6 py-3 flex items-center justify-between sticky top-0 z-40"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "font-bold text-white"
  }, "Admin ", /*#__PURE__*/React.createElement("span", {
    className: "text-[#ff3b3b]"
  }, "Panel")), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setTab('categories'),
    className: `px-3 py-1.5 rounded-md text-xs font-semibold transition ${tab === 'categories' ? 'bg-[#ff3b3b] text-white' : 'text-neutral-400 hover:text-white hover:bg-white/10'}`
  }, "Categories"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setTab('projects'),
    className: `px-3 py-1.5 rounded-md text-xs font-semibold transition ${tab === 'projects' ? 'bg-[#ff3b3b] text-white' : 'text-neutral-400 hover:text-white hover:bg-white/10'}`
  }, "Projects"), React.createElement("button", { onClick: () => setTab('story'), className: `px-3 py-1.5 rounded-md text-xs font-semibold transition ${tab === 'story' ? 'bg-[#ff3b3b] text-white' : 'text-neutral-400 hover:text-white hover:bg-white/10'}` }, "Story"), React.createElement("button", { onClick: () => setTab('about'), className: `px-3 py-1.5 rounded-md text-xs font-semibold transition ${tab === 'about' ? 'bg-[#ff3b3b] text-white' : 'text-neutral-400 hover:text-white hover:bg-white/10'}` }, "About"))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: resetDemoData,
    className: "text-[11px] text-neutral-500 hover:text-[#ff3b3b] transition"
  }, "Reset demos"), /*#__PURE__*/React.createElement("button", {
    onClick: onExit,
    className: "text-xs text-neutral-300 hover:text-white transition"
  }, "← View Site"))), /*#__PURE__*/React.createElement("div", {
    className: "max-w-5xl mx-auto p-6"
  }, tab === 'categories' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-lg font-bold text-white"
  }, "Doors / Categories"), /*#__PURE__*/React.createElement("button", {
    onClick: addCategory,
    className: "px-4 py-2 rounded-lg bg-[#ff3b3b] text-white text-xs font-semibold hover:bg-[#e02e2e] transition shadow-md"
  }, "+ Add Category")), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, data.categories.map((cat, i) => /*#__PURE__*/React.createElement("div", {
    key: cat.id,
    className: "bg-[#111116] rounded-xl p-4 flex items-center gap-4 shadow-lg border border-white/10"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 rounded-lg shrink-0 ring-1 ring-white/15",
    style: {
      background: cat.color
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-semibold text-sm text-white"
  }, cat.hoverTitle), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-neutral-400"
  }, cat.projects.length, " projects")), [-1, 1].map(d => /*#__PURE__*/React.createElement("button", {
    key: d,
    onClick: () => updateData({
      ...data,
      categories: moved(data.categories, i, d)
    }),
    className: "px-2 text-neutral-400 hover:text-white transition"
  }, d < 0 ? '↑' : '↓')), /*#__PURE__*/React.createElement("button", {
    onClick: () => setEditingCat(cat),
    className: "px-3 py-1.5 rounded-md text-xs font-medium bg-white/10 text-white hover:bg-white/20 transition"
  }, "Edit"), /*#__PURE__*/React.createElement("button", {
    onClick: () => deleteCategory(cat.id),
    className: "px-3 py-1.5 rounded-md text-xs font-medium text-[#ff5c5c] bg-red-500/15 border border-red-500/25 hover:bg-red-500/25 transition"
  }, "Delete"))))), tab === 'story' && React.createElement(StoryAdmin, { data, updateData }), tab === 'about' && React.createElement(AboutAdmin, { data, updateData }), tab === 'projects' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "mb-4"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, "Select Category"), /*#__PURE__*/React.createElement("select", {
    value: selectedCat,
    onChange: e => setSelectedCat(e.target.value),
    className: "px-3 py-2 rounded-lg border border-white/15 text-sm bg-[#111116] text-white focus:border-[#ff3b3b]"
  }, data.categories.map(c => /*#__PURE__*/React.createElement("option", {
    key: c.id,
    value: c.id,
    className: "bg-[#111116] text-white"
  }, c.hoverTitle)))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-lg font-bold text-white"
  }, "Projects in ", /*#__PURE__*/React.createElement("span", {
    className: "text-[#ff3b3b]"
  }, currentCat?.hoverTitle)), /*#__PURE__*/React.createElement("button", {
    onClick: addProject,
    className: "px-4 py-2 rounded-lg bg-[#ff3b3b] text-white text-xs font-semibold hover:bg-[#e02e2e] transition shadow-md"
  }, "+ Add Project")), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, (currentCat?.projects || []).map((rawProj, i) => {
    const proj = normalizeProject(rawProj);
    return /*#__PURE__*/React.createElement("div", {
      key: proj.id,
      className: "bg-[#111116] rounded-xl p-4 flex items-center gap-4 shadow-lg border border-white/10"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-24 h-14 rounded-lg bg-[#0b0b10] border border-white/10 overflow-hidden shrink-0"
    }, /*#__PURE__*/React.createElement(AdminThumb, {
      proj: proj
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-semibold text-sm text-white truncate"
    }, proj.title), /*#__PURE__*/React.createElement("div", {
      className: "text-xs text-neutral-400 truncate"
    }, proj.subtitle)), /*#__PURE__*/React.createElement("div", {
      className: "hidden sm:flex items-center gap-1.5 shrink-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] px-2.5 py-1 rounded-full bg-[#ff3b3b]/20 border border-[#ff3b3b]/35 text-[#ff6b6b] font-medium capitalize"
    }, proj.device), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] px-2.5 py-1 rounded-full bg-white/10 text-neutral-300 capitalize"
    }, proj.mediaType), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] px-2.5 py-1 rounded-full bg-white/5 text-neutral-400 capitalize"
    }, proj.side)), [-1, 1].map(d => /*#__PURE__*/React.createElement("button", {
      key: d,
      onClick: () => updateData({
        ...data,
        categories: data.categories.map(c => c.id === currentCat.id ? {
          ...c,
          projects: moved(c.projects, i, d)
        } : c)
      }),
      className: "px-2 text-neutral-400 hover:text-white transition"
    }, d < 0 ? '↑' : '↓')), /*#__PURE__*/React.createElement("button", {
      onClick: () => setEditingProj(proj),
      className: "px-3 py-1.5 rounded-md text-xs font-medium bg-white/10 text-white hover:bg-white/20 transition"
    }, "Edit"), /*#__PURE__*/React.createElement("button", {
      onClick: () => deleteProject(proj.id),
      className: "px-3 py-1.5 rounded-md text-xs font-medium text-[#ff5c5c] bg-red-500/15 border border-red-500/25 hover:bg-red-500/25 transition"
    }, "Delete"));
  }), (!currentCat?.projects || currentCat.projects.length === 0) && /*#__PURE__*/React.createElement("div", {
    className: "text-center text-sm text-neutral-500 py-12"
  }, "No projects yet. Add your first one.")))), editingCat && /*#__PURE__*/React.createElement(CategoryModal, {
    cat: editingCat,
    onSave: saveCategory,
    onClose: () => setEditingCat(null)
  }), editingProj && /*#__PURE__*/React.createElement(ProjectModal, {
    proj: editingProj,
    onSave: saveProject,
    onClose: () => setEditingProj(null)
  }));
}

// ─── CATEGORY MODAL ────────────────────────────────────────────
function CategoryModal({
  cat,
  onSave,
  onClose
}) {
  const [form, setForm] = useState({
    ...cat,
    checklistText: (cat.checklist || []).join('\n')
  });
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const handleSave = () => {
    const {
      checklistText,
      ...rest
    } = form;
    onSave({
      ...rest,
      doorLabel: (rest.doorLabel || '').replace(/\\n/g, '\n'),
      checklist: checklistText.split('\n').map(s => s.trim()).filter(Boolean)
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-[#111116] border border-white/10 text-white rounded-2xl shadow-[0_28px_90px_rgba(0,0,0,0.85)] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold text-white mb-4"
  }, "Edit Category"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, "Door Label (press Enter or use \\n for line break)"), /*#__PURE__*/React.createElement("textarea", {
    value: form.doorLabel,
    onChange: e => set('doorLabel', e.target.value),
    rows: 2,
    className: "w-full px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm resize-none focus:border-[#ff3b3b]"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Hover Title",
    value: form.hoverTitle,
    onChange: v => set('hoverTitle', v)
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Tagline",
    value: form.tagline,
    onChange: v => set('tagline', v)
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, "Signature Color"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    type: "color",
    value: form.color,
    onChange: e => set('color', e.target.value),
    className: "w-10 h-10 rounded-lg border border-white/15 bg-transparent cursor-pointer"
  }), /*#__PURE__*/React.createElement("input", {
    value: form.color,
    onChange: e => set('color', e.target.value),
    className: "flex-1 px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm focus:border-[#ff3b3b]"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 mt-2.5"
  }, DOOR_PALETTE.map(sw => {
    const active = (form.color || '').toLowerCase() === sw.hex.toLowerCase();
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: sw.hex,
      onClick: () => set('color', sw.hex),
      title: `${sw.name} (${sw.hex})`,
      className: `flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] border transition ${active ? 'border-white text-white bg-white/10' : 'border-white/15 text-neutral-400 hover:border-white/40 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "w-3.5 h-3.5 rounded-full border border-white/25 shrink-0",
      style: {
        background: sw.hex
      }
    }), /*#__PURE__*/React.createElement("span", null, sw.name));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, /*#__PURE__*/React.createElement(Upload, {
    label: "Door artwork",
    accept: "image/*",
    value: form.art,
    onChange: v => set('art', v)
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, "Checklist (one per line)"), /*#__PURE__*/React.createElement("textarea", {
    value: form.checklistText,
    onChange: e => set('checklistText', e.target.value),
    rows: 4,
    className: "w-full px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm resize-none focus:border-[#ff3b3b]"
  })))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mt-6"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "flex-1 py-2.5 rounded-lg bg-white/10 text-neutral-200 text-sm font-medium hover:bg-white/20 transition"
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    onClick: handleSave,
    className: "flex-1 py-2.5 rounded-lg bg-[#ff3b3b] text-white text-sm font-semibold hover:bg-[#e02e2e] transition"
  }, "Save"))));
}
function AdminThumb({
  proj
}) {
  const src = useMedia(proj.mediaUrl || proj.poster);
  if (!src) return /*#__PURE__*/React.createElement("div", {
    className: "w-full h-full flex items-center justify-center text-[10px] text-neutral-400"
  }, "No media");
  if (proj.mediaType === 'image' || !proj.mediaUrl) {
    return /*#__PURE__*/React.createElement("img", {
      src: src,
      alt: "",
      className: "w-full h-full object-cover"
    });
  }
  return /*#__PURE__*/React.createElement("video", {
    src: src,
    muted: true,
    className: "w-full h-full object-cover"
  });
}

// ─── PROJECT MODAL ─────────────────────────────────────────────
function ProjectModal({
  proj,
  onSave,
  onClose
}) {
  const normalized = normalizeProject(proj);
  const [form, setForm] = useState({
    ...normalized,
    tagsText: (normalized.tags || []).join(', ')
  });
  const set = (k, v) => setForm(f => ({
    ...f,
    [k]: v
  }));
  const handleMediaUrlChange = val => {
    setForm(f => {
      const next = {
        ...f,
        mediaUrl: val
      };
      if (looksLikeImage(val)) next.mediaType = 'image'; else if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(val)) next.mediaType = 'video';
      return next;
    });
  };
  const handleSave = () => {
    const {
      tagsText,
      ...rest
    } = form;
    onSave(normalizeProject({
      ...rest,
      tags: tagsText.split(',').map(s => s.trim()).filter(Boolean)
    }));
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-[#111116] border border-white/10 text-white rounded-2xl shadow-[0_28px_90px_rgba(0,0,0,0.85)] w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold text-white"
  }, "Edit Project"), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "w-8 h-8 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white flex items-center justify-center transition"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "mb-5 p-5 rounded-2xl bg-[#08080a] border border-white/10 flex items-center justify-center min-h-[180px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-[300px] flex items-center justify-center"
  }, /*#__PURE__*/React.createElement(DeviceMockup, {
    device: form.device,
    mediaType: form.mediaType,
    mediaUrl: form.mediaUrl,
    poster: form.poster,
    active: true,
    compact: true
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Title",
    value: form.title,
    onChange: v => set('title', v)
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Subtitle",
    value: form.subtitle,
    onChange: v => set('subtitle', v)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, "Description"), /*#__PURE__*/React.createElement("textarea", {
    value: form.desc,
    onChange: e => set('desc', e.target.value),
    rows: 3,
    className: "w-full px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm resize-none focus:border-[#ff3b3b]"
  })), React.createElement(GalleryInput, {
    images: form.gallery || [],
    onAdd: url => setForm(f => ({ ...f, gallery: [...(f.gallery || []), url] })),
    onRemove: n => setForm(f => ({ ...f, gallery: f.gallery.filter((_, m) => m !== n) }))
  }), React.createElement(Field, { label: "Website link", value: form.liveUrl || '', onChange: v => set('liveUrl', v) }), React.createElement(Field, { label: "Doc link", value: form.docUrl || '', onChange: v => set('docUrl', v) }), /*#__PURE__*/React.createElement(Field, {
    label: "Tags (comma separated)",
    value: form.tagsText,
    onChange: v => set('tagsText', v)
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1.5"
  }, "Device Frame"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, [{
    id: 'laptop',
    label: '💻 Laptop'
  }, {
    id: 'mobile',
    label: '📱 Mobile'
  }, {
    id: 'media',
    label: '🖼 Media Only'
  }].map(opt => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: opt.id,
    onClick: () => set('device', opt.id),
    className: `py-2.5 rounded-xl text-xs font-semibold transition ${form.device === opt.id ? 'bg-[#ff3b3b] text-white shadow-md' : 'bg-white/5 border border-white/10 text-neutral-300 hover:bg-white/10'}`
  }, opt.label)))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1.5"
  }, "Media Type"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, [{
    id: 'video',
    label: 'Video Loop'
  }, {
    id: 'image',
    label: 'Image'
  }].map(opt => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: opt.id,
    onClick: () => set('mediaType', opt.id),
    className: `flex-1 py-2 rounded-lg text-xs font-semibold transition ${form.mediaType === opt.id ? 'bg-[#ff3b3b] text-white' : 'bg-white/5 border border-white/10 text-neutral-300 hover:bg-white/10'}`
  }, opt.label)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1.5"
  }, "Mockup Side"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, ['left', 'right'].map(side => /*#__PURE__*/React.createElement("button", {
    type: "button",
    key: side,
    onClick: () => set('side', side),
    className: `flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition ${form.side === side ? 'bg-[#ff3b3b] text-white' : 'bg-white/5 border border-white/10 text-neutral-300 hover:bg-white/10'}`
  }, side))))), /*#__PURE__*/React.createElement("div", {
    className: "p-4 rounded-xl bg-[#0b0b10] border border-white/10 space-y-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-semibold text-white"
  }, "Project Media"), form.mediaUrl && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => set('mediaUrl', ''),
    className: "text-[11px] font-medium text-[#ff5c5c] hover:underline"
  }, "Delete media")), /*#__PURE__*/React.createElement(Upload, {
    label: "Upload Video or Image (saved locally in browser)",
    accept: "video/*,image/*",
    value: form.mediaUrl,
    onChange: (val, kind) => setForm(f => ({
      ...f,
      mediaUrl: val,
      ...(kind ? {
        mediaType: kind
      } : {})
    }))
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Or paste Video / Image URL",
    value: form.mediaUrl,
    onChange: handleMediaUrlChange
  })), form.mediaType === 'video' && /*#__PURE__*/React.createElement("div", {
    className: "p-4 rounded-xl bg-[#0b0b10] border border-white/10 space-y-3"
  }, /*#__PURE__*/React.createElement(Upload, {
    label: "Video Poster Image (optional)",
    accept: "image/*",
    value: form.poster,
    onChange: v => set('poster', v)
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Or paste Poster Image URL",
    value: form.poster,
    onChange: v => set('poster', v)
  }))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 mt-6"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "flex-1 py-2.5 rounded-lg bg-white/10 text-neutral-200 text-sm font-medium hover:bg-white/20 transition"
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleSave,
    className: "flex-1 py-2.5 rounded-lg bg-[#ff3b3b] text-white text-sm font-semibold hover:bg-[#e02e2e] transition shadow-md"
  }, "Save Project"))));
}
function Field({
  label,
  value,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium text-neutral-400 block mb-1"
  }, label), /*#__PURE__*/React.createElement("input", {
    value: value,
    onChange: e => onChange(e.target.value),
    className: "w-full px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm placeholder-neutral-500 focus:border-[#ff3b3b]"
  }));
}

function StoryAdmin({ data, updateData }) {
  const [editing, setEditing] = React.useState(null);
  const story = Array.isArray(data.story) ? data.story : [];

  const save = item => {
    const exists = story.find(s => s.id === item.id);
    const next = exists
      ? story.map(s => s.id === item.id ? item : s)
      : [...story, item];
    updateData({ ...data, story: next });
    setEditing(null);
  };

  const del = id => {
    if (!window.confirm('Delete this story item?')) return;
    updateData({ ...data, story: story.filter(s => s.id !== id) });
  };

  const add = () => setEditing({
    id: 's' + Date.now(),
    year: new Date().getFullYear().toString(),
    date: new Date().getFullYear().toString(),
    title: 'New Chapter',
    subtitle: 'Short subtitle',
    bullets: ['First bullet point']
  });

  const move = (i, d) => {
    const a = [...story];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    updateData({ ...data, story: a });
  };

  return React.createElement('div', null,
    React.createElement('div', { className: 'flex items-center justify-between mb-4' },
      React.createElement('h2', { className: 'text-lg font-bold text-white' }, 'My Story (Journey timeline)'),
      React.createElement('button', {
        onClick: add,
        className: 'px-4 py-2 rounded-lg bg-[#ff3b3b] text-white text-xs font-semibold hover:bg-[#e02e2e] transition shadow-md'
      }, '+ Add Story Item')
    ),
    React.createElement('div', { className: 'space-y-3' },
      story.map((item, i) => React.createElement('div', {
        key: item.id,
        className: 'bg-[#111116] rounded-xl p-4 flex items-center gap-4 shadow-lg border border-white/10'
      },
        React.createElement('div', { className: 'w-14 h-14 rounded-lg bg-[#0b0b10] border border-white/10 flex items-center justify-center text-[#ff3b3b] font-bold text-sm shrink-0' }, item.year),
        React.createElement('div', { className: 'flex-1 min-w-0' },
          React.createElement('div', { className: 'font-semibold text-sm text-white truncate' }, item.title),
          React.createElement('div', { className: 'text-xs text-neutral-400 truncate' }, item.subtitle)
        ),
        [-1, 1].map(d => React.createElement('button', {
          key: d,
          onClick: () => move(i, d),
          className: 'px-2 text-neutral-400 hover:text-white transition'
        }, d < 0 ? '↑' : '↓')),
        React.createElement('button', {
          onClick: () => setEditing(item),
          className: 'px-3 py-1.5 rounded-md text-xs font-medium bg-white/10 text-white hover:bg-white/20 transition'
        }, 'Edit'),
        React.createElement('button', {
          onClick: () => del(item.id),
          className: 'px-3 py-1.5 rounded-md text-xs font-medium text-[#ff5c5c] bg-red-500/15 border border-red-500/25 hover:bg-red-500/25 transition'
        }, 'Delete')
      )),
      story.length === 0 && React.createElement('div', { className: 'text-center text-sm text-neutral-500 py-12' }, 'No story items yet.')
    ),
    editing && React.createElement(StoryModal, {
      item: editing,
      onSave: save,
      onClose: () => setEditing(null)
    })
  );
}

function StoryModal({ item, onSave, onClose }) {
  const [form, setForm] = React.useState({
    ...item,
    bulletsText: (item.bullets || []).join('\n')
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const handleSave = () => {
    const { bulletsText, ...rest } = form;
    onSave({ ...rest, bullets: bulletsText.split('\n').map(s => s.trim()).filter(Boolean) });
  };
  return React.createElement('div', {
    className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4',
    onClick: onClose
  },
    React.createElement('div', {
      className: 'bg-[#111116] border border-white/10 text-white rounded-2xl shadow-[0_28px_90px_rgba(0,0,0,0.85)] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6',
      onClick: e => e.stopPropagation()
    },
      React.createElement('h3', { className: 'text-lg font-bold text-white mb-4' }, 'Edit Story Item'),
      React.createElement('div', { className: 'space-y-3' },
        React.createElement('div', { className: 'grid grid-cols-2 gap-3' },
          React.createElement(Field, { label: 'Year', value: form.year, onChange: v => set('year', v) }),
          React.createElement(Field, { label: 'Date label', value: form.date, onChange: v => set('date', v) })
        ),
        React.createElement(Field, { label: 'Title', value: form.title, onChange: v => set('title', v) }),
        React.createElement(Field, { label: 'Subtitle', value: form.subtitle, onChange: v => set('subtitle', v) }),
        React.createElement('div', null,
          React.createElement('label', { className: 'text-xs font-medium text-neutral-400 block mb-1' }, 'Bullets (one per line)'),
          React.createElement('textarea', {
            value: form.bulletsText,
            onChange: e => set('bulletsText', e.target.value),
            rows: 4,
            className: 'w-full px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm resize-none focus:border-[#ff3b3b]'
          })
        )
      ),
      React.createElement('div', { className: 'flex gap-2 mt-6' },
        React.createElement('button', { onClick: onClose, className: 'flex-1 py-2.5 rounded-lg bg-white/10 text-neutral-200 text-sm font-medium hover:bg-white/20 transition' }, 'Cancel'),
        React.createElement('button', { onClick: handleSave, className: 'flex-1 py-2.5 rounded-lg bg-[#ff3b3b] text-white text-sm font-semibold hover:bg-[#e02e2e] transition' }, 'Save')
      )
    )
  );
}

function AboutAdmin({ data, updateData }) {
  const h = React.createElement;
  const [rows, setRows] = React.useState(data.details || DEFAULT_DETAILS);
  const [saved, setSaved] = React.useState(false);
  const change = next => { setRows(next); setSaved(false); };
  const input = (i, j) => h('input', {
    value: rows[i][j], placeholder: j ? 'Value' : 'Label',
    onChange: e => change(rows.map((r, n) => n === i ? r.map((c, m) => m === j ? e.target.value : c) : r)),
    className: `${j ? 'flex-1' : 'w-40'} min-w-0 px-3 py-2 rounded-lg bg-[#0b0b10] border border-white/15 text-white text-sm`
  });
  const button = (label, onClick) => h('button', { onClick, className: 'px-4 py-2 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20' }, label);
  return h('div', { className: 'space-y-3' },
    h('h2', { className: 'text-lg font-bold text-white' }, 'Basic Details'),
    rows.map((r, i) => h('div', { key: i, className: 'flex gap-2' }, input(i, 0), input(i, 1),
      button('Remove', () => change(rows.filter((_, n) => n !== i))))),
    h('div', { className: 'flex gap-2' },
      button('+ Add row', () => change([...rows, ['', '']])),
      button(saved ? 'Saved' : 'Save', () => { updateData({ ...data, details: rows.filter(r => r[0] || r[1]) }); setSaved(true); })));
}

// ─── RENDER ────────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(App, null));
