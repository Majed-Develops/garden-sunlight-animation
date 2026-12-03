/* =========================================================================
       1. DRAGGABLE SHARED CHARACTER CONTAINER
       ========================================================================= */
    const wrapper = document.getElementById("characters-wrapper");
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    const activePointers = new Map();
    let pinchStartDistance = 0;
    let pinchStartScale = 1;

    function pointerDistance() {
      const points = [...activePointers.values()];
      return Math.hypot(points[0].clientX - points[1].clientX, points[0].clientY - points[1].clientY);
    }

    wrapper.addEventListener("pointerdown", (e) => {
      activePointers.set(e.pointerId, e);
      wrapper.setPointerCapture(e.pointerId);

      if (activePointers.size === 2) {
        isDragging = false;
        pinchStartDistance = pointerDistance();
        pinchStartScale = characterScale;
        return;
      }

      isDragging = true;
      const rect = wrapper.getBoundingClientRect();
      wrapper.style.transform = "none";
      wrapper.style.left = rect.left + "px";
      wrapper.style.top = rect.top + "px";
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      wrapper.setPointerCapture(e.pointerId);
    });

    wrapper.addEventListener("pointermove", (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, e);

      if (activePointers.size >= 2) {
        const distance = pointerDistance();
        if (pinchStartDistance > 0) {
          characterScale = Math.min(1.6, Math.max(0.6, pinchStartScale * distance / pinchStartDistance));
          wrapper.style.setProperty("--character-scale", characterScale.toFixed(2));
        }
        return;
      }

      if (!isDragging) return;
      wrapper.style.left = (e.clientX - dragOffsetX) + "px";
      wrapper.style.top = (e.clientY - dragOffsetY) + "px";
    });

    wrapper.addEventListener("pointerup", (e) => {
      activePointers.delete(e.pointerId);
      isDragging = false;
      pinchStartDistance = 0;
      if (wrapper.hasPointerCapture(e.pointerId)) wrapper.releasePointerCapture(e.pointerId);
    });

    wrapper.addEventListener("pointercancel", (e) => {
      activePointers.delete(e.pointerId);
      isDragging = false;
      pinchStartDistance = 0;
    });

    let characterScale = 1;

    function resizeCharacters(amount) {
      characterScale = Math.min(1.6, Math.max(0.6, characterScale + amount));
      wrapper.style.setProperty("--character-scale", characterScale.toFixed(1));
    }

    // Trackpad pinch (reported as Ctrl+wheel), Ctrl+scroll fallback, and mouse wheel resize.
    wrapper.addEventListener("wheel", (e) => {
      e.preventDefault();
      const isTrackpadPinch = e.ctrlKey;
      const resizeDirection = e.deltaY < 0 ? 1 : -1;
      resizeCharacters(resizeDirection * (isTrackpadPinch ? 0.04 : 0.08));
    }, { passive: false });

    /* =========================================================================
       2. BACKGROUND IMAGE PICKER (100% SCREEN)
       ========================================================================= */
    const bgTrigger = document.getElementById("bg-trigger");
    const bgInput = document.getElementById("bg-input");
    const bgLayer = document.getElementById("bg-layer");
    let recordingBackground = null;

    bgTrigger.addEventListener("click", () => bgInput.click());
    bgInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      bgLayer.style.backgroundImage = `url("${url}")`;
      const image = new Image();
      image.onload = () => recordingBackground = image;
      image.src = url;
    });

    /* =========================================================================
       3. EXPANDABLE PILLS (A / B -> X)
       ========================================================================= */
    const pillA = document.getElementById("pill-a");
    const btnToggleA = document.getElementById("btn-toggle-a");
    const pillB = document.getElementById("pill-b");
    const btnToggleB = document.getElementById("btn-toggle-b");

    function togglePill(pill, btn, label) {
      const expanding = !pill.classList.contains("expanded");
      if (expanding) {
        pillA.classList.remove("expanded");
        btnToggleA.textContent = "A";
        pillB.classList.remove("expanded");
        btnToggleB.textContent = "B";
      }
      pill.classList.toggle("expanded", expanding);
      btn.textContent = expanding ? "✕" : label;
    }

    btnToggleA.addEventListener("click", () => togglePill(pillA, btnToggleA, "A"));
    btnToggleB.addEventListener("click", () => togglePill(pillB, btnToggleB, "B"));

    /* =========================================================================
       4. SMOOTH INTERPOLATION ENGINE
       ========================================================================= */
    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    /* =========================================================================
       5. CHARACTER A POSES & ANIMATION CONTROLLER
       ========================================================================= */
    const domA = {
      bodyGroup: document.getElementById("a-body-group"),
      leftArm: document.getElementById("a-left-arm"),
      rightArm: document.getElementById("a-right-arm"),
      leftHand: document.getElementById("a-left-hand"),
      rightHand: document.getElementById("a-right-hand"),
      flipflop: document.getElementById("a-flipflop"),
      qmarks: document.getElementById("a-qmarks"),
      mouth: document.getElementById("a-mouth"),
      mouthCavity: document.getElementById("a-mouth-cavity"),
      eyeLeft: document.getElementById("a-eye-left"),
      eyeRight: document.getElementById("a-eye-right"),
      playBtn: document.getElementById("play-a")
    };

    const posesA = {
      neutral: {
        lsx: 104, lsy: 226, lex: 106, ley: 258, lwx: 112, lwy: 288,
        rsx: 194, rsy: 226, rex: 202, rey: 256, rwx: 206, rwy: 284,
        headTilt: 0, mouthCurve: 177, flipflopOp: 0
      },
      confused: {
        lsx: 102, lsy: 226, lex: 103, ley: 258, lwx: 105, lwy: 288,
        rsx: 194, rsy: 226, rex: 196, rey: 256, rwx: 196, rwy: 284,
        headTilt: -3, mouthCurve: 173, flipflopOp: 0
      },
      getout: {
        lsx: 92, lsy: 234, lex: 66, ley: 215, lwx: 76, lwy: 162,
        rsx: 194, rsy: 224, rex: 218, rey: 244, rwx: 198, rwy: 268,
        headTilt: 0, mouthCurve: 177, flipflopOp: 1
      },
      okay: {
        lsx: 104, lsy: 226, lex: 124, ley: 266, lwx: 152, lwy: 218,
        rsx: 194, rsy: 226, rex: 218, rey: 254, rwx: 232, rwy: 192,
        headTilt: -2, mouthCurve: 186, flipflopOp: 0
      },
      idk: {
        lsx: 104, lsy: 226, lex: 78, ley: 264, lwx: 66, lwy: 210,
        rsx: 194, rsy: 226, rex: 216, rey: 264, rwx: 228, rwy: 212,
        headTilt: 0, mouthCurve: 177, flipflopOp: 0
      },
      speaking: {
        lsx: 104, lsy: 226, lex: 116, ley: 264, lwx: 136, lwy: 234,
        rsx: 194, rsy: 226, rex: 212, rey: 260, rwx: 226, rwy: 216,
        headTilt: -1, mouthCurve: 176, flipflopOp: 0
      },
      facepalm: {
        lsx: 104, lsy: 226, lex: 128, ley: 184, lwx: 146, lwy: 154,
        rsx: 194, rsy: 226, rex: 202, rey: 256, rwx: 206, rwy: 284,
        headTilt: 0, mouthCurve: 177, flipflopOp: 0
      }
    };

    let currentA = { ...posesA.neutral };
    let animIdA = null;
    let mouthAnimIdA = null;
    let mouthOpenValA = 0; // 0 = closed, 1 = open
    let selectedExprA = "neutral";
    let toggleStateA = false;
    let timeoutA = null;
    const mouthMoveA = document.getElementById("mouth-move-a");

    function renderMouthA(openT) {
      // Smoothly opens jaw/mouth cavity from 0 to 1
      const scale = lerp(0.05, 1, openT);
      const yPos = lerp(179, 184, openT);
      domA.mouthCavity.setAttribute("opacity", openT > 0.02 ? Math.min(1, openT * 1.4).toFixed(3) : "0");
      domA.mouthCavity.setAttribute("transform", `translate(154, ${yPos}) scale(${scale})`);
      // Upper lip lifts slightly as mouth opens
      const upperCurve = lerp(currentA.mouthCurve, 171, openT);
      domA.mouth.setAttribute("d", `M 128 179 Q 162 ${upperCurve} 195 174`);
    }

    function renderA(p) {
      domA.leftArm.setAttribute("d", `M ${p.lsx} ${p.lsy} Q ${p.lex} ${p.ley} ${p.lwx} ${p.lwy}`);
      domA.rightArm.setAttribute("d", `M ${p.rsx} ${p.rsy} Q ${p.rex} ${p.rey} ${p.rwx} ${p.rwy}`);
      domA.leftHand.setAttribute("transform", `translate(${p.lwx}, ${p.lwy})`);
      domA.rightHand.setAttribute("transform", `translate(${p.rwx}, ${p.rwy})`);
      domA.flipflop.setAttribute("opacity", p.flipflopOp);
      domA.bodyGroup.setAttribute("transform", `rotate(${p.headTilt} 145 240)`);
      renderMouthA(mouthOpenValA);
    }

    function setEyesAClosed(closed) {
      domA.eyeLeft.setAttribute("transform", closed ? "translate(142 158) scale(1 0.18) translate(-142 -158)" : "");
      domA.eyeRight.setAttribute("transform", closed ? "translate(192 156) scale(1 0.18) translate(-192 -156)" : "");
    }

    function morphA(targetPose, duration = 420, onComplete = null) {
      if (animIdA) cancelAnimationFrame(animIdA);
      const start = { ...currentA };
      const t0 = performance.now();

      function step(now) {
        const raw = Math.min((now - t0) / duration, 1);
        const e = easeInOutCubic(raw);

        for (const key of ["lsx","lsy","lex","ley","lwx","lwy","rsx","rsy","rex","rey","rwx","rwy","headTilt","mouthCurve","flipflopOp"]) {
          currentA[key] = lerp(start[key], targetPose[key], e);
        }
        renderA(currentA);

        if (raw < 1) {
          animIdA = requestAnimationFrame(step);
        } else {
          currentA = { ...targetPose };
          renderA(currentA);
          if (onComplete) onComplete();
        }
      }
      animIdA = requestAnimationFrame(step);
    }

    function animateMouthA(targetOpen, duration = 260) {
      if (mouthAnimIdA) cancelAnimationFrame(mouthAnimIdA);
      const startVal = mouthOpenValA;
      const endVal = targetOpen ? 1 : 0;
      const t0 = performance.now();

      function step(now) {
        const raw = Math.min((now - t0) / duration, 1);
        const e = easeInOutCubic(raw);
        mouthOpenValA = lerp(startVal, endVal, e);
        renderMouthA(mouthOpenValA);

        if (raw < 1) {
          mouthAnimIdA = requestAnimationFrame(step);
        } else {
          mouthOpenValA = endVal;
          renderMouthA(mouthOpenValA);
        }
      }
      mouthAnimIdA = requestAnimationFrame(step);
    }

    document.querySelectorAll('.expr-btn[data-char="A"]').forEach((btn) => {
      btn.dataset.label = btn.textContent;
      btn.addEventListener("click", () => {
        if (btn.classList.contains("play-active")) {
          domA.playBtn.click();
          return;
        }

        document.querySelectorAll('.expr-btn[data-char="A"]').forEach(b => b.classList.remove("active"));
        document.querySelectorAll('.expr-btn[data-char="A"]').forEach(b => {
          b.classList.remove("play-active");
          b.textContent = b.dataset.label;
        });
        btn.classList.add("active");

        if (timeoutA) clearTimeout(timeoutA);
        selectedExprA = btn.dataset.expr;
        toggleStateA = false;
        animateMouthA(false, 180);
        setEyesAClosed(false);
        mouthMoveA.classList.remove("play-active");
        domA.qmarks.classList.remove("q-marks-anim");
        domA.qmarks.setAttribute("opacity", "0");

        if (selectedExprA === "neutral") {
          domA.playBtn.classList.add("hidden");
          morphA(posesA.neutral);
        } else {
          domA.playBtn.classList.add("hidden");
          btn.classList.add("play-active");
          btn.textContent = "▶ Play";
          if (selectedExprA === "confused") {
            morphA(posesA.confused);
          } else if (selectedExprA === "speaking") {
            morphA(posesA.speaking);
          } else if (selectedExprA === "facepalm") {
            morphA(posesA.facepalm);
          } else {
            morphA(posesA.neutral);
          }
        }

        if (selectedExprA !== "neutral") domA.playBtn.click();
      });
    });

    domA.playBtn.addEventListener("click", () => {
      if (timeoutA) clearTimeout(timeoutA);

      if (selectedExprA === "confused") {
        domA.qmarks.classList.remove("q-marks-anim");
        void domA.qmarks.offsetWidth;
        domA.qmarks.classList.add("q-marks-anim");
      } else if (selectedExprA === "getout") {
        toggleStateA = !toggleStateA;
        morphA(toggleStateA ? posesA.getout : posesA.neutral, 450);
      } else if (selectedExprA === "okay") {
        morphA(posesA.okay, 380, () => {
          timeoutA = setTimeout(() => {
            morphA(posesA.neutral, 400);
          }, 1000);
        });
      } else if (selectedExprA === "idk") {
        toggleStateA = !toggleStateA;
        morphA(toggleStateA ? posesA.idk : posesA.neutral, 400);
      } else if (selectedExprA === "speaking") {
        toggleStateA = !toggleStateA;
        animateMouthA(toggleStateA, 260);
      } else if (selectedExprA === "facepalm") {
        toggleStateA = !toggleStateA;
        setEyesAClosed(toggleStateA);
        morphA(toggleStateA ? posesA.facepalm : posesA.neutral, 450);
      }
    });

    mouthMoveA.addEventListener("click", () => {
      const opening = mouthOpenValA < 0.5;
      mouthMoveA.classList.toggle("play-active", opening);
      animateMouthA(opening, 260);
    });

    /* =========================================================================
       6. CHARACTER B POSES & ANIMATION CONTROLLER
       ========================================================================= */
    const domB = {
      leftArmOut: document.getElementById("b-left-arm-out"),
      leftArmIn: document.getElementById("b-left-arm-in"),
      rightArmOut: document.getElementById("b-right-arm-out"),
      rightArmIn: document.getElementById("b-right-arm-in"),
      leftHand: document.getElementById("b-left-hand"),
      rightHand: document.getElementById("b-right-hand"),
      lHandShape: document.getElementById("b-lhand-shape"),
      lHandOk: document.getElementById("b-lhand-ok"),
      rHandShape: document.getElementById("b-rhand-shape"),
      rHandThumb: document.getElementById("b-rhand-thumb"),
      scratchLines: document.getElementById("b-scratch-lines"),
      mouthOuter: document.getElementById("b-mouth-outer"),
      mouthInner: document.getElementById("b-mouth-inner"),
      eyeLeft: document.getElementById("b-eye-left"),
      eyeRight: document.getElementById("b-eye-right"),
      headGroup: document.getElementById("b-head-group"),
      playBtn: document.getElementById("play-b")
    };

    const posesB = {
      neutral: {
        lsx: 103, lsy: 216, lex: 93, ley: 252, lwx: 86, lwy: 280, lRot: 0,
        rsx: 143, rsy: 216, rex: 152, rey: 252, rwx: 158, rwy: 282, rRot: 0,
        okMode: 0, scratchOp: 0
      },
      idk: {
        lsx: 103, lsy: 216, lex: 90, ley: 254, lwx: 72, lwy: 238, lRot: 68,
        rsx: 143, rsy: 216, rex: 156, rey: 254, rwx: 174, rwy: 238, rRot: -68,
        okMode: 0, scratchOp: 0
      },
      confused: {
        lsx: 103, lsy: 216, lex: 66, ley: 185, lwx: 84, lwy: 112, lRot: 135,
        rsx: 143, rsy: 216, rex: 156, rey: 252, rwx: 172, rwy: 232, rRot: -65,
        okMode: 0, scratchOp: 1
      },
      okay: {
        lsx: 103, lsy: 216, lex: 68, ley: 206, lwx: 62, lwy: 144, lRot: 0,
        rsx: 143, rsy: 216, rex: 158, rey: 254, rwx: 172, rwy: 224, rRot: 0,
        okMode: 1, scratchOp: 0
      },
      speaking: {
        lsx: 103, lsy: 216, lex: 88, ley: 254, lwx: 70, lwy: 222, lRot: 115,
        rsx: 143, rsy: 216, rex: 152, rey: 252, rwx: 158, rwy: 282, rRot: 0,
        okMode: 0, scratchOp: 0
      },
      facepalm: {
        lsx: 103, lsy: 216, lex: 112, ley: 172, lwx: 126, lwy: 145, lRot: 180,
        rsx: 143, rsy: 216, rex: 152, rey: 252, rwx: 158, rwy: 282, rRot: 0,
        okMode: 0, scratchOp: 0
      }
    };

    let currentB = { ...posesB.neutral };
    let animIdB = null;
    let mouthAnimIdB = null;
    let mouthOpenValB = 0; // 0 = closed line, 1 = open mouth
    let selectedExprB = "neutral";
    let toggleStateB = false;
    let timeoutB = null;
    const mouthMoveB = document.getElementById("mouth-move-b");

    function renderMouthB(openT) {
      const rx = lerp(6, 11, openT);
      const ry = lerp(0.4, 7.5, openT);
      const cy = lerp(151, 153, openT);
      domB.mouthOuter.setAttribute("cx", "128");
      domB.mouthOuter.setAttribute("cy", cy.toFixed(2));
      domB.mouthOuter.setAttribute("rx", rx.toFixed(2));
      domB.mouthOuter.setAttribute("ry", ry.toFixed(2));

      domB.mouthInner.setAttribute("rx", lerp(0.1, 6, openT).toFixed(2));
      domB.mouthInner.setAttribute("ry", lerp(0.1, 3.5, openT).toFixed(2));
    }

    function renderB(p) {
      const lPath = `M ${p.lsx} ${p.lsy} L ${p.lex} ${p.ley} L ${p.lwx} ${p.lwy}`;
      domB.leftArmOut.setAttribute("d", lPath);
      domB.leftArmIn.setAttribute("d", lPath);
      domB.leftHand.setAttribute("transform", `translate(${p.lwx}, ${p.lwy}) rotate(${p.lRot})`);

      const rPath = `M ${p.rsx} ${p.rsy} L ${p.rex} ${p.rey} L ${p.rwx} ${p.rwy}`;
      domB.rightArmOut.setAttribute("d", rPath);
      domB.rightArmIn.setAttribute("d", rPath);
      domB.rightHand.setAttribute("transform", `translate(${p.rwx}, ${p.rwy}) rotate(${p.rRot})`);

      domB.scratchLines.setAttribute("opacity", p.scratchOp);

      const showOk = p.okMode > 0.5;
      domB.lHandShape.setAttribute("opacity", showOk ? "0" : "1");
      domB.lHandOk.setAttribute("opacity", showOk ? "1" : "0");
      domB.rHandShape.setAttribute("opacity", showOk ? "0" : "1");
      domB.rHandThumb.setAttribute("opacity", showOk ? "1" : "0");

      renderMouthB(mouthOpenValB);
    }

    function setEyesBClosed(closed) {
      domB.eyeLeft.setAttribute("transform", closed ? "translate(106 133) scale(1 0.18) translate(-106 -133)" : "");
      domB.eyeRight.setAttribute("transform", closed ? "translate(151 133) scale(1 0.18) translate(-151 -133)" : "");
    }

    function setBFacePalmLayer(active) {
      if (active) {
        domB.headGroup.parentNode.appendChild(domB.leftArmOut);
        domB.headGroup.parentNode.appendChild(domB.leftArmIn);
        domB.headGroup.parentNode.appendChild(domB.leftHand);
      } else {
        domB.headGroup.parentNode.insertBefore(domB.leftArmOut, domB.headGroup);
        domB.headGroup.parentNode.insertBefore(domB.leftArmIn, domB.headGroup);
        domB.headGroup.parentNode.insertBefore(domB.leftHand, domB.headGroup);
      }
    }

    function morphB(targetPose, duration = 420, onComplete = null) {
      if (animIdB) cancelAnimationFrame(animIdB);
      const start = { ...currentB };
      const t0 = performance.now();

      function step(now) {
        const raw = Math.min((now - t0) / duration, 1);
        const e = easeInOutCubic(raw);

        for (const key of ["lsx","lsy","lex","ley","lwx","lwy","lRot","rsx","rsy","rex","rey","rwx","rwy","rRot","okMode","scratchOp"]) {
          currentB[key] = lerp(start[key], targetPose[key], e);
        }
        renderB(currentB);

        if (raw < 1) {
          animIdB = requestAnimationFrame(step);
        } else {
          currentB = { ...targetPose };
          renderB(currentB);
          if (onComplete) onComplete();
        }
      }
      animIdB = requestAnimationFrame(step);
    }

    function animateMouthB(targetOpen, duration = 260) {
      if (mouthAnimIdB) cancelAnimationFrame(mouthAnimIdB);
      const startVal = mouthOpenValB;
      const endVal = targetOpen ? 1 : 0;
      const t0 = performance.now();

      function step(now) {
        const raw = Math.min((now - t0) / duration, 1);
        const e = easeInOutCubic(raw);
        mouthOpenValB = lerp(startVal, endVal, e);
        renderMouthB(mouthOpenValB);

        if (raw < 1) {
          mouthAnimIdB = requestAnimationFrame(step);
        } else {
          mouthOpenValB = endVal;
          renderMouthB(mouthOpenValB);
        }
      }
      mouthAnimIdB = requestAnimationFrame(step);
    }

    document.querySelectorAll('.expr-btn[data-char="B"]').forEach((btn) => {
      btn.dataset.label = btn.textContent;
      btn.addEventListener("click", () => {
        if (btn.classList.contains("play-active")) {
          domB.playBtn.click();
          return;
        }

        document.querySelectorAll('.expr-btn[data-char="B"]').forEach(b => b.classList.remove("active"));
        document.querySelectorAll('.expr-btn[data-char="B"]').forEach(b => {
          b.classList.remove("play-active");
          b.textContent = b.dataset.label;
        });
        btn.classList.add("active");

        if (timeoutB) clearTimeout(timeoutB);
        selectedExprB = btn.dataset.expr;
        toggleStateB = false;
        animateMouthB(false, 180);
        setEyesBClosed(false);
        setBFacePalmLayer(false);
        mouthMoveB.classList.remove("play-active");

        if (selectedExprB === "neutral") {
          domB.playBtn.classList.add("hidden");
          morphB(posesB.neutral);
        } else {
          domB.playBtn.classList.add("hidden");
          btn.classList.add("play-active");
          btn.textContent = "▶ Play";
          if (selectedExprB === "speaking") {
            morphB(posesB.speaking);
          } else if (selectedExprB === "facepalm") {
            morphB(posesB.facepalm);
          } else {
            morphB(posesB.neutral);
          }
        }

        if (selectedExprB !== "neutral") domB.playBtn.click();
      });
    });

    domB.playBtn.addEventListener("click", () => {
      if (timeoutB) clearTimeout(timeoutB);

      if (selectedExprB === "idk") {
        toggleStateB = !toggleStateB;
        morphB(toggleStateB ? posesB.idk : posesB.neutral, 400);
      } else if (selectedExprB === "confused") {
        toggleStateB = !toggleStateB;
        morphB(toggleStateB ? posesB.confused : posesB.neutral, 440);
      } else if (selectedExprB === "okay") {
        morphB(posesB.okay, 380, () => {
          timeoutB = setTimeout(() => {
            morphB(posesB.neutral, 400);
          }, 1000);
        });
      } else if (selectedExprB === "speaking") {
        toggleStateB = !toggleStateB;
        animateMouthB(toggleStateB, 260);
      } else if (selectedExprB === "facepalm") {
        toggleStateB = !toggleStateB;
        setEyesBClosed(toggleStateB);
        setBFacePalmLayer(toggleStateB);
        morphB(toggleStateB ? posesB.facepalm : posesB.neutral, 450);
      }
    });

    mouthMoveB.addEventListener("click", () => {
      const opening = mouthOpenValB < 0.5;
      mouthMoveB.classList.toggle("play-active", opening);
      animateMouthB(opening, 260);
    });

    /* =========================================================================
       7. KEYBOARD EXPRESSION SHORTCUTS
       ========================================================================= */
    const heldKeys = new Set();
    let lastShortcutCharacter = null;

    document.addEventListener("keydown", (e) => {
      heldKeys.add(e.code);

      if (e.repeat) return;

      const digit = Number(e.key);
      const character = heldKeys.has("KeyA") ? "A" : heldKeys.has("KeyB") ? "B" : null;
      const maxShortcut = character === "A" ? 6 : 5;

      if (e.shiftKey && character && digit >= 1 && digit <= maxShortcut) {
        e.preventDefault();
        const buttons = document.querySelectorAll(`.expr-btn[data-char="${character}"]`);
        buttons[digit - 1].click();
        lastShortcutCharacter = character;
      } else if (e.key === "Control" && lastShortcutCharacter) {
        e.preventDefault();
        (lastShortcutCharacter === "A" ? domA.playBtn : domB.playBtn).click();
      }
    });

    document.addEventListener("keyup", (e) => heldKeys.delete(e.code));
    window.addEventListener("blur", () => heldKeys.clear());

    /* =========================================================================
       8. SCENE-ONLY VIDEO RECORDER
       ========================================================================= */
    const recordTrigger = document.getElementById("record-trigger");
    const recordLabel = document.getElementById("record-label");
    const recordingReview = document.getElementById("recording-review");
    const recordingPreview = document.getElementById("recording-preview");
    const saveRecording = document.getElementById("save-recording");
    const discardRecording = document.getElementById("discard-recording");
    let mediaRecorder = null;
    let microphoneStream = null;
    let recordingCanvas = null;
    let recordingFrameId = null;
    let recordedChunks = [];
    let recordedUrl = null;
    const recordingSvgFrames = new Map();

    const propsMenu = document.getElementById("props-menu");
    const menuTrigger = document.getElementById("menu-trigger");
    const propInput = document.getElementById("prop-image-input");
    const propsLibrary = document.getElementById("props-library");
    const propsDock = document.getElementById("props-dock");
    const propsLayer = document.getElementById("props-layer");
    const propsCount = document.getElementById("props-count");
    let imageProps = JSON.parse(localStorage.getItem("garden-image-props") || "[]");

    menuTrigger.addEventListener("click", () => {
      const open = propsMenu.classList.toggle("open");
      menuTrigger.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", (e) => {
      if (!propsMenu.classList.contains("open")) return;
      if (e.target.closest("#props-menu, #menu-trigger")) return;
      propsMenu.classList.remove("open");
      menuTrigger.setAttribute("aria-expanded", "false");
    });

    function saveImageProps() {
      localStorage.setItem("garden-image-props", JSON.stringify(imageProps));
    }

    function renderImageProps() {
      propsLibrary.innerHTML = "";
      propsDock.innerHTML = "";
      propsCount.textContent = `${imageProps.length}/10`;

      imageProps.forEach((prop) => {
        const libraryItem = document.createElement("div");
        libraryItem.className = "prop-library-item";
        libraryItem.title = "Add to scene";
        const thumb = document.createElement("img");
        thumb.src = prop.src;
        const remove = document.createElement("button");
        remove.className = "prop-remove";
        remove.textContent = "×";
        remove.title = "Remove image";
        remove.addEventListener("click", (e) => {
          e.stopPropagation();
          imageProps = imageProps.filter(item => item.id !== prop.id);
          saveImageProps();
          renderImageProps();
        });
        libraryItem.append(thumb, remove);
        libraryItem.addEventListener("click", () => addPropToScene(prop));
        propsLibrary.appendChild(libraryItem);

        const toggle = document.createElement("button");
        toggle.className = "prop-toggle";
        toggle.title = "Show or hide image";
        const toggleImage = document.createElement("img");
        toggleImage.src = prop.src;
        toggle.appendChild(toggleImage);
        toggle.addEventListener("click", () => {
          prop.visible = !prop.visible;
          let sceneProp = document.getElementById(`scene-prop-${prop.id}`);
          if (!sceneProp && prop.visible) {
            addPropToScene(prop);
            sceneProp = document.getElementById(`scene-prop-${prop.id}`);
          }
          if (sceneProp) sceneProp.hidden = !prop.visible;
          toggle.classList.toggle("hidden-prop", !prop.visible);
          saveImageProps();
        });
        propsDock.appendChild(toggle);
      });
    }

    function addPropToScene(prop) {
      let sceneProp = document.getElementById(`scene-prop-${prop.id}`);
      if (!sceneProp) {
        sceneProp = document.createElement("div");
        sceneProp.id = `scene-prop-${prop.id}`;
        sceneProp.className = "scene-prop";
        const image = document.createElement("img");
        image.src = prop.src;
        sceneProp.appendChild(image);
        propsLayer.appendChild(sceneProp);
        const pointers = new Map();
        let pinchDistance = 0;
        let pinchWidth = 140;

        const resizeProp = (amount) => {
          const currentWidth = parseFloat(sceneProp.style.width) || prop.width || 140;
          prop.width = Math.max(40, Math.min(window.innerWidth * 0.8, currentWidth + amount));
          sceneProp.style.width = `${prop.width}px`;
          saveImageProps();
        };

        sceneProp.addEventListener("wheel", (e) => {
          e.preventDefault();
          e.stopPropagation();
          resizeProp(e.deltaY < 0 ? (e.ctrlKey ? 4 : 8) : (e.ctrlKey ? -4 : -8));
        }, { passive: false });

        sceneProp.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          sceneProp.setPointerCapture(e.pointerId);

          if (pointers.size === 2) {
            const points = [...pointers.values()];
            pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
            pinchWidth = parseFloat(sceneProp.style.width) || prop.width || 140;
            return;
          }

          const startX = e.clientX;
          const startY = e.clientY;
          const startLeft = sceneProp.offsetLeft;
          const startTop = sceneProp.offsetTop;
          const move = (event) => {
            if (pointers.size > 1) {
              pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
              const points = [...pointers.values()];
              const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
              if (pinchDistance > 0) resizeProp((pinchWidth * distance / pinchDistance) - (parseFloat(sceneProp.style.width) || pinchWidth));
              return;
            }
            sceneProp.style.left = `${startLeft + event.clientX - startX}px`;
            sceneProp.style.top = `${startTop + event.clientY - startY}px`;
            prop.x = sceneProp.offsetLeft;
            prop.y = sceneProp.offsetTop;
          };
          const end = (event) => {
            pointers.delete(event.pointerId);
            pinchDistance = 0;
            sceneProp.removeEventListener("pointermove", move);
            sceneProp.removeEventListener("pointerup", end);
            saveImageProps();
          };
          sceneProp.addEventListener("pointermove", move);
          sceneProp.addEventListener("pointerup", end);
          sceneProp.addEventListener("pointercancel", end);
        });
      }
      sceneProp.style.left = `${prop.x ?? 40}px`;
      sceneProp.style.top = `${prop.y ?? 100}px`;
      sceneProp.style.width = `${prop.width ?? 140}px`;
      sceneProp.hidden = !prop.visible;
    }

    propInput.addEventListener("change", () => {
      [...propInput.files].slice(0, 10 - imageProps.length).forEach(file => {
        const reader = new FileReader();
        reader.onload = () => {
          imageProps.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, src: reader.result, x: 40, y: 100, visible: true });
          saveImageProps();
          renderImageProps();
        };
        reader.readAsDataURL(file);
      });
      propInput.value = "";
    });

    renderImageProps();
    imageProps.filter(prop => prop.visible).forEach(addPropToScene);

    function drawCover(ctx, image, width, height) {
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    }

    function drawRecordingFrame(ctx, width, height) {
      ctx.fillStyle = "#FAFAFA";
      ctx.fillRect(0, 0, width, height);

      if (recordingBackground && recordingBackground.complete) {
        drawCover(ctx, recordingBackground, width, height);
      } else {
        ctx.fillStyle = "#E4E4E7";
        for (let x = 0; x < width; x += 20) {
          for (let y = 0; y < height; y += 20) ctx.fillRect(x, y, 1, 1);
        }
      }

      document.querySelectorAll(".char-box svg").forEach((svg) => {
        const rect = svg.getBoundingClientRect();
        let frame = recordingSvgFrames.get(svg.id);
        if (!frame) {
          frame = { ready: null, loading: false };
          recordingSvgFrames.set(svg.id, frame);
        }

        if (frame.ready) ctx.drawImage(frame.ready, rect.left, rect.top, rect.width, rect.height);

        if (!frame.loading) {
          frame.loading = true;
          const image = new Image();
          image.onload = () => {
            frame.ready = image;
            frame.loading = false;
          };
          image.onerror = () => frame.loading = false;
          const source = new XMLSerializer().serializeToString(svg);
          image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
        }
      });

      document.querySelectorAll(".scene-prop:not([hidden]) img").forEach((image) => {
        const rect = image.getBoundingClientRect();
        if (image.complete) ctx.drawImage(image, rect.left, rect.top, rect.width, rect.height);
      });

      recordingFrameId = requestAnimationFrame(() => drawRecordingFrame(ctx, width, height));
    }

    function preferredRecordingType() {
      const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
      return types.find(type => MediaRecorder.isTypeSupported(type)) || "";
    }

    async function startRecording() {
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
        alert("Recording is not supported in this browser.");
        return;
      }

      try {
        microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (error) {
        const continueWithoutMic = confirm("Microphone access was not granted. Record without microphone audio?");
        if (!continueWithoutMic) return;
        microphoneStream = null;
      }

      recordingCanvas = document.createElement("canvas");
      recordingSvgFrames.clear();
      recordingCanvas.width = window.innerWidth;
      recordingCanvas.height = window.innerHeight;
      const ctx = recordingCanvas.getContext("2d");
      drawRecordingFrame(ctx, recordingCanvas.width, recordingCanvas.height);

      const sceneStream = recordingCanvas.captureStream(30);
      if (microphoneStream) {
        microphoneStream.getAudioTracks().forEach(track => sceneStream.addTrack(track));
      }

      recordedChunks = [];
      const mimeType = preferredRecordingType();
      mediaRecorder = new MediaRecorder(sceneStream, mimeType ? { mimeType } : undefined);
      mediaRecorder.addEventListener("dataavailable", e => {
        if (e.data.size) recordedChunks.push(e.data);
      });
      mediaRecorder.addEventListener("stop", finishRecording);
      mediaRecorder.start(250);
      recordTrigger.classList.add("recording");
      recordLabel.textContent = "End recording";
    }

    function stopRecording() {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      cancelAnimationFrame(recordingFrameId);
      microphoneStream?.getTracks().forEach(track => track.stop());
      recordTrigger.classList.remove("recording");
      recordLabel.textContent = "Record";
    }

    function finishRecording() {
      const type = mediaRecorder.mimeType || "video/webm";
      const blob = new Blob(recordedChunks, { type });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      recordedUrl = URL.createObjectURL(blob);
      recordingPreview.src = recordedUrl;
      recordingReview.classList.add("open");
    }

    function closeRecordingReview() {
      recordingPreview.pause();
      recordingPreview.removeAttribute("src");
      recordingPreview.load();
      recordingReview.classList.remove("open");
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      recordedUrl = null;
    }

    recordTrigger.addEventListener("click", () => {
      if (mediaRecorder?.state === "recording") stopRecording();
      else startRecording();
    });

    saveRecording.addEventListener("click", () => {
      if (!recordedUrl) return;
      const link = document.createElement("a");
      link.href = recordedUrl;
      link.download = `character-recording-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`;
      link.click();
      closeRecordingReview();
    });

    discardRecording.addEventListener("click", closeRecordingReview);

    // Initial render
    renderA(currentA);
    renderB(currentB);
