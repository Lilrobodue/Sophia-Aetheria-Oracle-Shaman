/**
 * Aetheria Session Guide (prescription-engine.js, v2 with the Guide's words)
 * Primary target: Sophia Oracle Shaman. Also usable by RCT and Coherence Lab.
 *
 * Takes what the person shares (what they're carrying, their state, time,
 * history, real-time EEG) and suggests a listening session: primary frequency,
 * supporting frequencies, walk pattern, duration, coherence target, real-time
 * adaptation rules, safety notes, and a plain-language explanation.
 *
 * The words follow the Aetheria Guide: we don't say a sound heals or cures.
 * Where a tradition teaches that, we write 'Traditionally associated with …'
 * and tag it Tradition. Nothing in Aetheria is a treatment; for a health
 * concern, see a qualified professional.
 * So a session is offered as practice and intention. The tone and walk
 * pairings carry the tag 'design' (Design choice), the herbal lines 'tradition'.
 * The code names (PrescriptionEngine, generatePrescription, CONDITION_MAP and
 * the condition keys) stay as they were, so callers keep working.
 *
 * Module style: UMD-ish. Attaches `PrescriptionEngine` to the global object and
 * sets module.exports under CommonJS. Depends on IntervalAnalysis for
 * recommendDuration / DURATION_PROTOCOL (loaded first), with a local fallback
 * so the engine also works standalone. The duration labels are the engine's
 * own (DURATION_LABELS), whichever copy of IntervalAnalysis is loaded.
 */
(function (global) {
  'use strict';

  // ─── DURATION PROTOCOL (mirror of interval-analysis; fallback if not loaded) ───
  const IA = global.IntervalAnalysis || (typeof require !== 'undefined' ? safeRequire('./interval-analysis.js') : null);

  function safeRequire(p) { try { return require(p); } catch (e) { return null; } }

  // Minutes: least, usual, most. Our design choice, based on what studies of meditation, slow breathing
  // and low sound have used. No study compares the three ranges.
  const DURATION_LABELS = {
    HEAD: 'A good length for this range',
    HEART: 'A good length for this range',
    GUT: 'A good length for this range',
    FULL_ALIGNMENT: 'All three ranges',
    VORTEX: 'A good length for this walk',
    OUROBOROS: 'Closed loop, complete circuit',
    CABI: 'Full CABI journey, 110 steps',
  };
  const DURATION_NOTE = 'The lengths are our design choice, based on what studies of meditation, slow breathing and low sound have used. No study compares the three ranges.';

  const DURATION_PROTOCOL = (IA && IA.DURATION_PROTOCOL) || {
    HEAD:  { min: 10, optimal: 15, max: 20,  label: DURATION_LABELS.HEAD },
    HEART: { min: 15, optimal: 20, max: 30,  label: DURATION_LABELS.HEART },
    GUT:   { min: 20, optimal: 30, max: 45,  label: DURATION_LABELS.GUT },
    FULL_ALIGNMENT: { min: 60, optimal: 75, max: 90, label: DURATION_LABELS.FULL_ALIGNMENT },
    VORTEX: { min: 40, optimal: 45, max: 50, label: DURATION_LABELS.VORTEX },
    OUROBOROS: { min: 25, optimal: 30, max: 40, label: DURATION_LABELS.OUROBOROS },
    CABI:  { min: 75, optimal: 90, max: 120, label: DURATION_LABELS.CABI },
  };

  const recommendDuration = (IA && IA.recommendDuration) || function (regime, walkType) {
    const WALK_PROTOCOL = { 'Layer Ascent': 'FULL_ALIGNMENT', 'Pillar Walk': 'HEART', 'Flying Star Vortex': 'VORTEX', 'CAB': 'FULL_ALIGNMENT', 'Ouroboros': 'OUROBOROS', 'CABI': 'CABI' };
    if (walkType) {
      const key = DURATION_PROTOCOL[walkType] ? walkType : WALK_PROTOCOL[walkType];
      if (key && DURATION_PROTOCOL[key]) return DURATION_PROTOCOL[key];
    }
    if (regime && DURATION_PROTOCOL[regime]) return DURATION_PROTOCOL[regime];
    return DURATION_PROTOCOL.FULL_ALIGNMENT;
  };

  // The engine's own words for a duration protocol (found by identity, else by its numbers).
  function durationLabel(proto) {
    if (!proto) return '';
    const keys = Object.keys(DURATION_PROTOCOL);
    const key = keys.find(k => DURATION_PROTOCOL[k] === proto) ||
      keys.find(k => DURATION_PROTOCOL[k].min === proto.min && DURATION_PROTOCOL[k].optimal === proto.optimal && DURATION_PROTOCOL[k].max === proto.max);
    return (key && DURATION_LABELS[key]) || proto.label || '';
  }

  // A session under the usual range says what the range is. Short is never a fault.
  function shortNote(proto, minutes) {
    return minutes < proto.min ? `The usual range is ${proto.min}-${proto.max} min; a shorter session is fine too.` : null;
  }

  function average(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0; }

  // ─── THE GUIDE'S WORDS ───
  const PRACTICE_NOTE = 'This is a listening practice, not a treatment. For a health concern, see a qualified professional.';
  const TAGS_NOTE = 'The tone and walk pairings are our design choice.';
  const TAGS_NOTE_HERBS = 'The tone and walk pairings are our design choice; the herbal lines are tradition.';
  const CRISIS_RESOURCES = 'If you’re in danger, or thinking about ending your life, please reach out now: call or text 988 in the US or Canada, call your local emergency number, or find a line near you at findahelpline.com. Or call someone you trust. A sound session can’t stand in for that help.';
  const HERB_CAUTION = 'Herbs can interact with medicines and aren’t right for everyone: ask a doctor or pharmacist first if you take any medicine, or are pregnant or breastfeeding.';

  // How a condition key reads in a sentence (the keys stay as they are).
  const CONDITION_LABELS = {
    anxiety: 'anxiety', ocd: 'OCD', depression: 'depression', ptsd: 'PTSD', dissociation: 'dissociation',
    fnd: 'FND', tbi: 'a brain injury (TBI)', schizoaffective: 'schizoaffective disorder', bipolar_1: 'bipolar I',
    autism: 'autism', chronic_pain: 'chronic pain', migraines: 'migraines', plantar_fasciitis: 'plantar fasciitis',
    gerd: 'reflux (GERD)', interstitial_cystitis: 'interstitial cystitis', pcos: 'PCOS', insomnia: 'sleeplessness',
    tinnitus: 'tinnitus',
  };
  function conditionLabel(key) {
    if (!key) return '';
    return CONDITION_LABELS[key] || String(key).replace(/_/g, ' ');
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 2: SAFETY FILTER (runs FIRST)
  // ═══════════════════════════════════════════════════════════════
  function applySafetyFilter(userInput) {
    const warnings = [];
    const contraindicated = [];
    const safety = userInput.safety || {};
    const state = userInput.state || {};

    // ─── VON WILLEBRAND DISEASE ───
    if (safety.vonWillebrand || safety.bleedingDisorder) {
      warnings.push({
        type: 'von_willebrand',
        severity: 'high',
        message: 'A bleeding disorder (von Willebrand disease) is noted. Some herbs this guide can name affect bleeding: turmeric, ginger, feverfew, skullcap, ginkgo biloba and concentrated garlic. Ask your doctor before using any of them.',
        herbs_requiring_clearance: ['turmeric', 'ginger', 'feverfew', 'skullcap', 'ginkgo', 'garlic']
      });
    }

    // ─── BIPOLAR MANIA RISK ───
    if (safety.bipolarType) {
      if (state.mood === 'agitated') {
        warnings.push({
          type: 'bipolar_mania_risk',
          severity: 'medium',
          message: 'Agitated, with bipolar disorder noted: this session stays with grounding GUT tones and a calm HEART bridge, and skips the bright HEAD tones. If the agitation grows, stop and reach out to your care team or someone you trust.',
        });
        contraindicated.push('HEAD_when_agitated');
      }
      if (state.mood === 'depressed' && safety.bipolarType === 1) {
        warnings.push({
          type: 'bipolar_depression',
          severity: 'low',
          message: 'Low mood, with bipolar disorder noted: this session starts with gentle GUT tones and rises slowly to HEART, with no sudden jumps to the bright HEAD tones.',
        });
      }
    }

    // ─── ENERGY DEPLETION ───
    if (state.energyLevel === 'depleted') {
      warnings.push({
        type: 'energy_depleted',
        severity: 'medium',
        message: 'Your energy is low today: a shorter session with gentle tones, Layer Ascent or a single tone, rather than the long walks (CABI, Vortex).',
      });
    }

    // ─── CRISIS MODE ───
    if (state.mode === 'crisis') {
      warnings.push({
        type: 'crisis_mode',
        severity: 'high',
        message: `${CRISIS_RESOURCES} One steady tone (528 Hz) is offered alongside that help, never instead of it.`,
      });
    }

    return { warnings, contraindicated };
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 3: CONDITION -> FREQUENCY MAPPING
  // Each pairing is a design choice (tag 'design'), not a treatment.
  // ═══════════════════════════════════════════════════════════════
  const CONDITION_MAP = {
    // ─── NEUROLOGICAL ───
    anxiety: {
      primary: { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' },
      secondary: [
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' },
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Flying Star Vortex', 'Ouroboros'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'For anxious days we start on the GUT layer, the ground of the cube, with 639 Connection, then turn to SOURCE (2178 Hz) at the HEART’s centre as a place to settle.'
    },
    ocd: {
      primary: { regime: 'GUT', pos: 7, hz: 741, name: 'Awakening' },
      secondary: [
        { regime: 'GUT', pos: 4, hz: 417, name: 'Transmutation' },
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Flying Star Vortex'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'For looping thoughts, 741 Awakening leads, then 417 Transmutation, traditionally associated with change, on the Flying Star Vortex: its spiral never walks the same line twice.'
    },
    depression: {
      primary: { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
      secondary: [
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' },
        { regime: 'GUT', pos: 3, hz: 396, name: 'Liberation' }
      ],
      regime_priority: 'HEART',
      walk_affinity: ['Layer Ascent', 'Pillar Walk'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'For heavy days, 528 Love Frequency leads, with 396 Liberation, traditionally associated with letting go, on a climb toward SOURCE (2178 Hz).'
    },
    ptsd: {
      primary: { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent', 'Pillar Walk'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'We begin on 174 Foundation, the lowest tone, and stay in the GUT layer, with the body and the ground, before any emotional work.'
    },
    dissociation: {
      primary: { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
      secondary: [
        { regime: 'GUT', pos: 8, hz: 852, name: 'Intuition' },
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'We stay close to the ground: 174 Foundation, the lowest tone, as an anchor for your attention in the body, on a walk with nothing disorienting. Layer Ascent goes one predictable step at a time.'
    },
    fnd: {
      primary: { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
      secondary: [
        { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent', 'Ouroboros'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'When everything feels like too much, we stay in the GUT layer: 528 Love Frequency leads, with 174 Foundation beneath it. An unhurried session gives time to slow right down.'
    },
    tbi: {
      primary: { regime: 'HEAD', pos: 5, hz: 4920, name: 'Expressive Truth' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' }
      ],
      regime_priority: 'HEAD',
      walk_affinity: ['Pillar Walk', 'Ouroboros'],
      duration_tier: 'HEAD',
      tag: 'design',
      description: 'After a brain injury we pair the session with the HEAD layer: 4920 Expressive Truth leads, with 528 Love Frequency and SOURCE (2178 Hz), the centre of the cube. The Pillar Walk joins body, feeling and mind at each step.'
    },
    schizoaffective: {
      primary: { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' }
      ],
      regime_priority: 'HEART',
      walk_affinity: ['Layer Ascent', 'Pillar Walk'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'SOURCE (2178 Hz), the centre of the cube, is the session’s still point. In unsettled times we keep to gentle walks with nothing disorienting, rising slowly, and always start in GUT before any HEART or HEAD work.'
    },
    bipolar_1: {
      primary: { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' }
      ],
      regime_priority: 'HEART',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'SOURCE (2178 Hz), the centre of the cube, is the still point. On low days: gentle GUT tones rising to HEART. On high, racing days: GUT only, with no HEAD tones. Layer Ascent keeps every step predictable.'
    },
    autism: {
      primary: { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
      secondary: [
        { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
        { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'We keep to the GUT layer and predictable walks, at a comfortable volume: no Vortex unless you know it well, since its spiral can feel disorienting. 174 Foundation for the ground, 528 Love Frequency to settle.'
    },
    // ─── PAIN ───
    chronic_pain: {
      primary: { regime: 'GUT', pos: 3, hz: 396, name: 'Liberation' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 8, hz: 852, name: 'Intuition' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Flying Star Vortex', 'Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'For pain that stays, 396 Liberation leads, traditionally associated with letting go, in unhurried GUT sessions.'
    },
    migraines: {
      primary: { regime: 'GUT', pos: 9, hz: 963, name: 'Sri Yantra' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'With a migraine, nothing bright: quiet, low volume, gentle GUT tones. 963 Sri Yantra, at the top of the GUT layer, leads, with 174 Foundation and 528 Love Frequency beneath it, in quiet, unhurried sessions. Stop if sound makes it worse.'
    },
    plantar_fasciitis: {
      primary: { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
      secondary: [
        { regime: 'GUT', pos: 3, hz: 396, name: 'Liberation' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'A pairing by image: 174 Foundation, the lowest tone, for the body’s own foundation, the feet, in unhurried GUT sessions.'
    },
    // ─── DIGESTIVE ───
    gerd: {
      primary: { regime: 'GUT', pos: 4, hz: 417, name: 'Transmutation' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: '417 Transmutation leads, traditionally associated with change, with the middle tones of the GUT layer, the layer we pair with the body.'
    },
    // ─── BLADDER ───
    interstitial_cystitis: {
      primary: { regime: 'GUT', pos: 4, hz: 417, name: 'Transmutation' },
      secondary: [
        { regime: 'GUT', pos: 3, hz: 396, name: 'Liberation' },
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'GUT tones, the layer we pair with the body: 417 Transmutation leads, traditionally associated with change, with 396 Liberation and 528 Love Frequency.'
    },
    // ─── HORMONAL ───
    pcos: {
      primary: { regime: 'GUT', pos: 6, hz: 639, name: 'Connection' },
      secondary: [
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' },
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent', 'Pillar Walk'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'PCOS touches many parts of the body and of life, so we pair it with 639 Connection, then the climb from GUT to SOURCE (2178 Hz) at the HEART’s centre.'
    },
    // ─── SLEEP ───
    insomnia: {
      primary: { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
      secondary: [
        { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
        { regime: 'GUT', pos: 9, hz: 963, name: 'Sri Yantra' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'GUT',
      tag: 'design',
      description: 'For winding down: 174 Foundation, the lowest tone, and a slow Layer Ascent that stays in GUT, with no climb to the bright HEAD tones before sleep. Take all the time you like to wind down.'
    },
    // ─── TINNITUS ───
    tinnitus: {
      primary: { regime: 'GUT', pos: 5, hz: 528, name: 'Love Frequency' },
      secondary: [
        { regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' },
        { regime: 'HEART', pos: 5, hz: 2178, name: 'SOURCE' }
      ],
      regime_priority: 'GUT',
      walk_affinity: ['Layer Ascent'],
      duration_tier: 'HEART',
      tag: 'design',
      description: 'Low and middle GUT tones at a comfortable volume; we skip the high tones. If your tinnitus is severe, use speakers at a moderate volume, not headphones. Stop if a tone makes the ringing louder.'
    },
  };

  // ═══════════════════════════════════════════════════════════════
  // LAYER 4: MULTI-CONDITION PRIORITY ENGINE
  // ═══════════════════════════════════════════════════════════════
  const URGENCY_SCORES = {
    migraines: 9, anxiety: 8, dissociation: 8, insomnia: 7, chronic_pain: 7,
    gerd: 6, interstitial_cystitis: 6,
    fnd: 5, depression: 5, ptsd: 5, ocd: 5, bipolar_1: 5, schizoaffective: 5,
    tbi: 4, autism: 4, tinnitus: 4, pcos: 3, plantar_fasciitis: 3,
  };

  function prioritizeConditions(conditions, currentState) {
    currentState = currentState || {};
    conditions = conditions || [];

    // RULE 1: Crisis overrides everything
    if (currentState.mode === 'crisis') {
      return {
        crisis: true,
        primary: 'crisis_grounding',
        protocol: 'immediate',
        frequency: { hz: 528, regime: 'GUT', pos: 5 },
        walk: 'none',
        duration: 'unlimited',
        dominantRegime: 'GUT',
        secondary: [],
        note: 'Crisis: crisis resources first, and one steady tone with no walk'
      };
    }

    // RULE 2: Acute condition takes priority
    const acuteCondition = conditions.find(c => c === currentState.primary);

    // RULE 3: Score each condition by urgency (acute gets +3)
    const scored = conditions.map(c => ({
      condition: c,
      score: (URGENCY_SCORES[c] || 3) + (c === acuteCondition ? 3 : 0)
    }));
    scored.sort((a, b) => b.score - a.score);

    if (!scored.length) {
      return { prioritized: [], primary: null, secondary: [], regimeConsensus: null, dominantRegime: 'GUT' };
    }

    // RULE 4: Check for regime consensus across top 3
    const regimes = scored.slice(0, 3).map(s => CONDITION_MAP[s.condition] && CONDITION_MAP[s.condition].regime_priority);
    const regimeConsensus = regimes.every(r => r === regimes[0]) ? regimes[0] : null;

    return {
      prioritized: scored,
      primary: scored[0].condition,
      secondary: scored.slice(1, 3).map(s => s.condition),
      regimeConsensus,
      dominantRegime: regimeConsensus || (CONDITION_MAP[scored[0].condition] && CONDITION_MAP[scored[0].condition].regime_priority) || 'GUT',
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 5: WALK SELECTION ENGINE
  // ═══════════════════════════════════════════════════════════════
  const WALK_STEPS = (IA && IA.WALK_STEPS) || {
    'Layer Ascent': 27, 'Pillar Walk': 27, 'Flying Star Vortex': 27,
    'CAB': 81, 'Ouroboros': 29, 'CABI': 110,
  };

  function selectWalk(priority, userInput) {
    const { primary, secondary, dominantRegime } = priority;
    const constraints = userInput.constraints || {};
    const state = userInput.state || {};
    const safety = userInput.safety || {};
    const primaryMap = CONDITION_MAP[primary];

    // ─── TIME CONSTRAINTS ───
    if (constraints.availableTime < 20) {
      return {
        walk: 'single_frequency', steps: 1,
        reason: 'One tone, held, suits this length.',
        duration: constraints.availableTime
      };
    }
    if (constraints.availableTime < 35) {
      return {
        walk: 'Layer Ascent', steps: 27,
        reason: 'Layer Ascent visits all three layers in the least time.',
        duration: Math.min(constraints.availableTime, recommendDuration(dominantRegime).optimal)
      };
    }

    // ─── EXPERIENCE LEVEL ───
    if (constraints.experience === 'beginner') {
      return {
        walk: 'Layer Ascent', steps: 27,
        reason: 'New to the walks: Layer Ascent is the gentlest and most predictable. Its straight climb is a good way to get to know the 27 frequencies.',
        duration: recommendDuration(dominantRegime).min
      };
    }

    // ─── SAFETY CONSTRAINTS ───
    if (safety.bipolarType && state.mood === 'agitated') {
      return {
        walk: 'Layer Ascent', steps: 27,
        reason: 'Agitation, with bipolar disorder noted: a gentle, predictable walk in GUT only, with no Vortex (it can feel disorienting) and no HEAD tones.',
        duration: recommendDuration('GUT').optimal,
        restriction: 'GUT_regime_only'
      };
    }

    if (primary === 'dissociation' || primary === 'autism') {
      return {
        walk: (primaryMap && primaryMap.walk_affinity[0]) || 'Layer Ascent', steps: 27,
        reason: `With ${conditionLabel(primary)}, a predictable walk: one step after the next, so you always know where you are.`,
        duration: recommendDuration(dominantRegime).optimal
      };
    }

    // ─── ENERGY LEVEL ───
    if (state.energyLevel === 'depleted' || state.energyLevel === 'low') {
      return {
        walk: 'Layer Ascent', steps: 27,
        reason: 'Low energy: a gentle walk that asks nothing of you. Just listen.',
        duration: recommendDuration(dominantRegime).min
      };
    }

    // ─── CONDITION-SPECIFIC WALK MATCHING ───
    if (secondary.length >= 2 && state.energyLevel === 'good' && constraints.availableTime >= 90) {
      return {
        walk: 'CABI', steps: 110,
        reason: 'Several things on your mind, with the time and energy for a long session. CABI walks the whole cube (81 steps), then closes with the Ouroboros (29 steps): the full journey.',
        duration: recommendDuration('CABI').optimal
      };
    }

    if (userInput.intention === 'meditation' || userInput.intention === 'exploration') {
      return {
        walk: 'Ouroboros', steps: 29,
        reason: 'For meditation or exploration: the Ouroboros is the closed figure-8, visiting all 27 frequencies and crossing SOURCE three times. The infinite loop, for consciousness work.',
        duration: recommendDuration('OUROBOROS').optimal
      };
    }

    if (['anxiety', 'ocd'].includes(primary) && constraints.experience !== 'beginner') {
      return {
        walk: 'Flying Star Vortex', steps: 27,
        reason: 'The Vortex’s spiral never walks the same line twice. We chose it for anxious or looping thoughts, as a picture of stepping out of the loop.',
        duration: recommendDuration('VORTEX').optimal
      };
    }

    if (['ptsd', 'depression'].includes(primary) || userInput.intention === 'emotional_release') {
      return {
        walk: 'Pillar Walk', steps: 27,
        reason: 'For emotional work: at each position the Pillar Walk climbs GUT (the body) → HEART (feeling) → HEAD (the mind), so every step joins the three.',
        duration: recommendDuration('HEART').optimal
      };
    }

    if (['chronic_pain', 'fnd', 'plantar_fasciitis'].includes(primary)) {
      return {
        walk: 'Layer Ascent', steps: 27,
        reason: 'For the body: Layer Ascent stays longest in the GUT layer before it climbs.',
        duration: recommendDuration('GUT').optimal
      };
    }

    if (userInput.intention === 'complete_healing' && constraints.availableTime >= 60) {
      return {
        walk: 'CAB', steps: 81,
        reason: 'A complete session, with the time for it: CAB walks the cube three ways, Vortex (spiral), Ascent (linear) and Pillar (vertical).',
        duration: recommendDuration('FULL_ALIGNMENT').optimal
      };
    }

    // Default: use the primary condition's affinity
    const defaultWalk = (primaryMap && primaryMap.walk_affinity && primaryMap.walk_affinity[0]) || 'Layer Ascent';
    return {
      walk: defaultWalk,
      steps: WALK_STEPS[defaultWalk] || 27,
      reason: `The walk we pair with ${conditionLabel(primary)}. ${(primaryMap && primaryMap.description) || 'The standard walk.'}`,
      duration: recommendDuration(dominantRegime).optimal
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 6: REAL-TIME ADAPTATION ENGINE (only when EEG connected)
  // ═══════════════════════════════════════════════════════════════
  const ADAPTATION_RULES = {
    coherence_stall: {
      trigger: 'EEG coherence has not increased by at least 5 points in 10 minutes',
      actions: [
        { priority: 1, action: 'shift_to_source', description: 'Switch to SOURCE (2178 Hz) for 5 minutes as a reset point. SOURCE is the centre of the cube: if nothing else is settling, return to the centre.' },
        { priority: 2, action: 'change_walk', description: 'If the current walk is Layer Ascent, switch to Vortex. If Vortex, switch to Pillar. A new pattern may help after the brain gets used to the old one.' },
        { priority: 3, action: 'reduce_regime', description: 'If in the HEAD layer, drop to HEART. If in HEART, drop to GUT. The listener may want more grounding before climbing.' }
      ]
    },
    coherence_drop: {
      trigger: 'EEG coherence drops more than 10 points from session peak',
      actions: [
        { priority: 1, action: 'immediate_grounding', description: 'Switch to Foundation (174 Hz), the lowest tone, and hold it for 5 minutes. Something changed; start again from the ground.' },
        { priority: 2, action: 'check_external', description: 'Ask the listener: "Your coherence dropped — is something happening around you? (noise, an interruption, discomfort)" The drop may have nothing to do with the tones.' }
      ]
    },
    coherence_achieved: {
      trigger: 'EEG coherence exceeds target for 5 consecutive minutes',
      actions: [
        { priority: 1, action: 'maintain', description: 'Target reached. Keep the current frequency and walk; don’t change what is working. The listener has found their resonance.' },
        { priority: 2, action: 'optional_ascend', description: 'If the listener is experienced and time remains, offer: "Coherence is strong. Would you like to climb to the next layer?" This deepens the session for advanced listeners.' }
      ]
    },
    high_delta: {
      trigger: 'Delta power exceeds 40% of total power for 3+ minutes',
      actions: [
        { priority: 1, action: 'check_intention', description: 'If the intention is "sleep", this is what we hoped for: the listener is falling asleep. Lower the volume gradually and let the session carry on quietly as they drift off.' },
        { priority: 2, action: 'gentle_activation', description: 'If the intention is not sleep, the listener may be drifting or zoning out. Bring in a higher tone (HEART range) for 2 minutes to re-engage, then return to the session’s tone.' }
      ]
    },
    high_beta: {
      trigger: 'Beta power exceeds 35% for 5+ minutes and increasing',
      actions: [
        { priority: 1, action: 'ground_immediately', description: 'Beta is climbing: the listener may be getting wound up rather than settling. Switch to Foundation (174 Hz), lower the volume and slow everything down. If they have mentioned bipolar disorder, check in gently and suggest pausing.' }
      ]
    },
  };

  function evaluateAdaptation(eegData, sessionState, prescription) {
    const adaptations = [];
    eegData = eegData || {};
    sessionState = sessionState || {};
    const cohHistory = eegData.coherenceHistory || [];

    // Check coherence trend over last 10 minutes (600 samples at 1/sec)
    const recentCoherence = cohHistory.slice(-600);
    if (recentCoherence.length >= 600) {
      const firstHalf = average(recentCoherence.slice(0, 300));
      const secondHalf = average(recentCoherence.slice(300));

      if (secondHalf - firstHalf < 5) {
        adaptations.push(ADAPTATION_RULES.coherence_stall);
      }

      const peak = Math.max.apply(null, recentCoherence);
      const current = recentCoherence[recentCoherence.length - 1];
      if (peak - current > 10) {
        adaptations.push(ADAPTATION_RULES.coherence_drop);
      }

      const optimal = prescription && prescription.coherenceTarget && prescription.coherenceTarget.optimal;
      if (optimal != null && current >= optimal) {
        const lastFive = recentCoherence.slice(-300);
        if (lastFive.every(v => v >= optimal)) {
          adaptations.push(ADAPTATION_RULES.coherence_achieved);
        }
      }
    }

    // Check band powers
    if (eegData.delta > 0.40 && sessionState.minutesAtHighDelta >= 3) {
      adaptations.push(ADAPTATION_RULES.high_delta);
    }
    if (eegData.beta > 0.35 && sessionState.minutesAtHighBeta >= 5) {
      adaptations.push(ADAPTATION_RULES.high_beta);
    }

    return adaptations;
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 7: SESSION ASSEMBLY
  // ═══════════════════════════════════════════════════════════════
  function generatePrescription(userInput) {
    userInput = userInput || {};
    userInput.conditions = userInput.conditions || { active: [] };
    userInput.state = userInput.state || {};
    userInput.constraints = userInput.constraints || {};

    // ─── STEP 1: SAFETY ───
    const safety = applySafetyFilter(userInput);

    // ─── STEP 2: PRIORITIZE CONDITIONS ───
    const priority = prioritizeConditions(userInput.conditions.active, userInput.state);

    // ─── CRISIS SHORT-CIRCUIT (robustness fix: crisis has no CONDITION_MAP entry) ───
    if (priority.crisis) {
      const prescription = {
        crisis: true,
        frequency: { hz: 528, regime: 'GUT', pos: 5, name: 'Love Frequency' },
        supportingFrequencies: [{ regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' }],
        walk: { name: 'single_frequency', steps: 1, reason: 'One steady tone, with no walk.' },
        duration: { recommended: null, minimum: null, actual: null, adequate: true, label: 'As long as you like', warning: null },
        coherenceTarget: { minimum: 0, optimal: 0, stretch: 0, athenaRequired: !!userInput.constraints.athenaConnected },
        trackFilter: { minimumCoherenceScore: 70, preferredRegime: 'GUT', requiredFrequency: 528, walkOrder: 'single_frequency' },
        safety: safety.warnings,
        contraindicated: safety.contraindicated,
        conditions: { primary: 'crisis_grounding', secondary: [], dominantRegime: 'GUT', allConditions: userInput.conditions.active },
        adaptation: userInput.constraints.athenaConnected ? ADAPTATION_RULES : null,
        historyContext: null,
        crisisResources: CRISIS_RESOURCES,
        practiceNote: PRACTICE_NOTE,
      };
      prescription.explanation = generateExplanation(prescription, userInput);
      return prescription;
    }

    // ─── STEP 3: GET PRIMARY FREQUENCY ───
    const primaryCondition = CONDITION_MAP[priority.primary];
    if (!primaryCondition) {
      // Unknown / empty conditions — default to a gentle grounding session
      const dr = priority.dominantRegime || 'GUT';
      const proto = recommendDuration(dr);
      const actual = Math.min(userInput.constraints.availableTime || proto.optimal, proto.optimal);
      const fallback = {
        frequency: { hz: 528, regime: 'GUT', pos: 5, name: 'Love Frequency' },
        supportingFrequencies: [{ regime: 'GUT', pos: 1, hz: 174, name: 'Foundation' }],
        walk: { name: 'Layer Ascent', steps: 27, reason: 'Nothing specific shared: the standard grounding walk.' },
        duration: { recommended: proto.optimal, minimum: proto.min, actual, adequate: actual >= proto.min, label: durationLabel(proto), warning: shortNote(proto, actual) },
        coherenceTarget: { minimum: 50, optimal: 70, stretch: 85, athenaRequired: !!userInput.constraints.athenaConnected },
        trackFilter: { minimumCoherenceScore: 70, preferredRegime: dr, requiredFrequency: 528, walkOrder: 'Layer Ascent' },
        safety: safety.warnings, contraindicated: safety.contraindicated,
        conditions: { primary: priority.primary, secondary: priority.secondary, dominantRegime: dr, allConditions: userInput.conditions.active },
        adaptation: userInput.constraints.athenaConnected ? ADAPTATION_RULES : null,
        historyContext: null,
        practiceNote: PRACTICE_NOTE,
      };
      fallback.explanation = generateExplanation(fallback, userInput);
      return fallback;
    }
    // Clone so we never mutate the shared CONDITION_MAP entry
    const primaryFrequency = Object.assign({}, primaryCondition.primary);

    // Check if historical data suggests a different frequency works better
    if (userInput.history && userInput.history.effectiveFrequencies && userInput.history.effectiveFrequencies.length > 0) {
      const effectiveMatch = primaryCondition.secondary.find(
        s => userInput.history.effectiveFrequencies.includes(s.hz)
      );
      if (effectiveMatch) {
        primaryFrequency.alternative = effectiveMatch;
        primaryFrequency.alternativeReason = 'Your earlier sessions went well with this frequency.';
      }
    }

    // ─── STEP 4: SELECT WALK ───
    const walk = selectWalk(priority, userInput);

    // ─── STEP 5: CALCULATE DURATION ───
    const durationProtocol = recommendDuration(
      priority.dominantRegime,
      walk.walk !== 'single_frequency' ? walk.walk : null
    );

    const actualDuration = Math.min(
      userInput.constraints.availableTime != null ? userInput.constraints.availableTime : durationProtocol.optimal,
      durationProtocol.optimal
    );
    const durationAdequate = actualDuration >= durationProtocol.min;

    // ─── STEP 6: SET COHERENCE TARGET ───
    const hist = userInput.history;
    const coherenceTarget = {
      minimum: Math.max(50, ((hist && hist.averageCoherence) || 50) - 10),
      optimal: Math.max(70, ((hist && hist.averageCoherence) || 60) + 10),
      stretch: Math.min(95, ((hist && hist.averageCoherence) || 60) + 25),
      athenaRequired: !!userInput.constraints.athenaConnected,
    };

    // ─── STEP 7: BUILD TRACK FILTER CRITERIA ───
    const trackFilter = {
      minimumCoherenceScore: 70,
      preferredRegime: priority.dominantRegime,
      requiredFrequency: primaryFrequency.hz,
      walkOrder: walk.walk,
    };

    // ─── STEP 8: ASSEMBLE THE SESSION ───
    const prescription = {
      frequency: primaryFrequency,
      supportingFrequencies: primaryCondition.secondary,
      walk: { name: walk.walk, steps: walk.steps, reason: walk.reason, restriction: walk.restriction || null },
      duration: {
        recommended: durationProtocol.optimal,
        minimum: durationProtocol.min,
        actual: actualDuration,
        adequate: durationAdequate,
        label: durationLabel(durationProtocol),
        warning: shortNote(durationProtocol, actualDuration),
      },
      coherenceTarget,
      trackFilter,
      safety: safety.warnings,
      contraindicated: safety.contraindicated,
      conditions: {
        primary: priority.primary,
        secondary: priority.secondary,
        dominantRegime: priority.dominantRegime,
        allConditions: userInput.conditions.active,
      },
      adaptation: userInput.constraints.athenaConnected ? ADAPTATION_RULES : null,
      historyContext: hist ? {
        sessionsCompleted: hist.totalSessions,
        averageCoherence: hist.averageCoherence,
        bestWalk: hist.bestWalk,
        improving: hist.averageCoherence > 60,
      } : null,
      practiceNote: PRACTICE_NOTE,
    };

    // ─── STEP 9: NATURAL LANGUAGE EXPLANATION ───
    prescription.explanation = generateExplanation(prescription, userInput);

    return prescription;
  }

  // ═══════════════════════════════════════════════════════════════
  // LAYER 8: NATURAL LANGUAGE OUTPUT
  // ═══════════════════════════════════════════════════════════════
  function generateExplanation(prescription, userInput) {
    const p = prescription;
    const state = userInput.state || {};
    let explanation = '';

    // Crisis: the help comes first, the tone second.
    if (p.crisis) {
      explanation += `${CRISIS_RESOURCES}\n\n`;
      explanation += `If it helps while you reach out, one steady tone is here: ${p.frequency.hz} Hz (${p.frequency.name}), for as long as you like. `;
      explanation += `Breathe slowly. You don’t have to do anything else.`;
      // Nothing else: no walk, no herbs, no other notes (they stay in p.safety for the caller).
      return explanation;
    }

    // Opening
    const mood = state.mood || 'neutral';
    const energy = state.energyLevel || 'moderate';
    if (p.conditions.primary) {
      explanation += `Based on what you shared — ${mood} mood, ${energy} energy, with ${conditionLabel(p.conditions.primary)} on your mind — `;
    } else {
      explanation += `Based on what you shared — ${mood} mood and ${energy} energy — `;
    }
    explanation += `here is a session to try:\n\n`;

    // Frequency
    explanation += `**Primary frequency:** ${p.frequency.hz} Hz (${p.frequency.name}). `;
    explanation += `${(CONDITION_MAP[p.conditions.primary] && CONDITION_MAP[p.conditions.primary].description) || ''}\n\n`;

    // Walk
    if (p.walk.name === 'single_frequency') {
      explanation += `**Approach:** One tone. No walk — just ${p.frequency.hz} Hz, held. `;
      explanation += `${p.walk.reason}\n\n`;
    } else {
      explanation += `**Walk:** ${p.walk.name} (${p.walk.steps} steps). `;
      explanation += `${p.walk.reason}\n\n`;
    }

    // Duration
    if (p.duration.actual != null) {
      explanation += `**Duration:** ${p.duration.actual} minutes. `;
      explanation += p.duration.warning ? `${p.duration.warning} ` : `${p.duration.label}. `;
      explanation += `${DURATION_NOTE}\n\n`;
    }

    // Coherence target
    if (p.coherenceTarget.athenaRequired) {
      explanation += `**Coherence target:** Aim for ${p.coherenceTarget.optimal}% coherence on your Athena headband. `;
      explanation += `If coherence doesn't begin rising within the first 10 minutes, the app will suggest changes. `;
      explanation += `When coherence holds above ${p.coherenceTarget.optimal}% for 5 minutes, you’ve reached the session’s target.\n\n`;
    }

    // Safety
    if (p.safety && p.safety.length > 0) {
      explanation += `**Safety notes:**\n`;
      for (const warning of p.safety) explanation += `⚠️ ${warning.message}\n`;
      explanation += '\n';
    }

    // History
    if (p.historyContext && p.historyContext.sessionsCompleted > 5) {
      explanation += `**Your history:** Over ${p.historyContext.sessionsCompleted} sessions, your average coherence is ${p.historyContext.averageCoherence}%. `;
      if (p.historyContext.bestWalk) explanation += `Your strongest walk has been ${p.historyContext.bestWalk}. `;
      if (p.historyContext.improving) explanation += `Your average is above 60% — keep going.`;
      explanation += '\n\n';
    }

    // Herbal tradition
    const herbalPairings = getHerbalPairing(p.conditions.primary);
    if (herbalPairings) explanation += `**Herbal tradition:** ${herbalPairings} ${HERB_CAUTION}\n\n`;

    // The Guide's rule
    explanation += `${herbalPairings ? TAGS_NOTE_HERBS : TAGS_NOTE} ${PRACTICE_NOTE}\n\n`;

    // Closing
    explanation += `Find a comfortable position. Close your eyes if you wish. `;
    explanation += `Just listen; your only job is to be present.`;

    return explanation;
  }

  // Herbal lines are tradition (tag 'tradition'), in the Guide's form.
  const HERBAL_TAG = 'tradition';
  function getHerbalPairing(condition) {
    const PAIRINGS = {
      anxiety: 'Lemon balm and passionflower tea, before or during the session, traditionally associated with calm.',
      insomnia: 'Passionflower, valerian and hops tea with honey, 30 minutes before the session, a traditional bedtime brew.',
      chronic_pain: 'Tart cherry juice (4-8 oz) before the session, traditionally associated with easing aches.',
      gerd: 'Marshmallow root cold infusion, sipped during the session, traditionally associated with soothing the stomach.',
      interstitial_cystitis: 'Marshmallow root cold infusion through the day, with nettle tea, traditionally associated with soothing.',
      depression: 'Tulsi (holy basil) tea before the session, traditionally associated with lifting the spirits in Ayurveda.',
      migraines: 'Diluted peppermint oil on the temples and ginger tea, traditionally associated with easing headaches.',
      ptsd: 'Tulsi and lemon balm tea, traditionally associated with calm, and a sprig of rosemary to hold: its strong scent is a simple way to notice the present moment.',
      dissociation: 'Hold fresh rosemary: its strong scent is a simple way to notice the present moment.',
      ocd: 'Lemon balm tea, traditionally associated with calm.',
      fnd: 'A chamomile and lemon balm blend, traditionally associated with calm, without caffeine.',
      tbi: 'A handful of blueberries and walnuts before the session, a simple snack to start with.',
      pcos: 'Nettle and ashwagandha tea, traditionally associated with balance in Ayurveda.',
    };
    return PAIRINGS[condition] || null;
  }

  // ─── SELF TEST ───
  // The words a session must never use (the Guide's rule), after its one negation, the practice note.
  const CLAIM_WORDS = /\b(heal(s|ed|ers?|ing)?|cur(e|es|ed|ing)|repair\w*|treat\w*|therap\w*|prescri\w*|protocol|dose\w*|tissue\w*|neuroprotect\w*|gaba|cox-2|inflammation|hormon\w*|thyroid|mucilage|retrain\w*|diagnos\w*|detected|safest|effective|pineal|dna|detox\w*|immun\w*|miracle\w*|cellular)\b/i;
  function claimWordsIn(text) {
    const m = String(text || '').split(PRACTICE_NOTE).join(' ').match(CLAIM_WORDS);
    return m ? m[0] : null;
  }

  function selfTest() {
    const results = [];
    const check = (name, cond) => { results.push({ name, pass: !!cond }); };

    // Every condition produces a complete session, in the Guide's words
    let allOk = true;
    let wordsOk = true;
    Object.keys(CONDITION_MAP).forEach(cond => {
      const rx = generatePrescription({
        conditions: { active: [cond], primary: cond, severity: 6 },
        state: { mode: 'maintenance', energyLevel: 'moderate', mood: 'neutral' },
        constraints: { availableTime: 45, athenaConnected: false, experience: 'intermediate' },
      });
      if (!rx || !rx.frequency || !rx.walk || !rx.duration || !rx.explanation) allOk = false;
      if (claimWordsIn(rx.explanation) || !rx.explanation.includes(PRACTICE_NOTE)) wordsOk = false;
    });
    check('all CONDITION_MAP entries produce complete sessions', allOk);
    check('every session is offered as practice, with no treatment words', wordsOk);

    // Safety: Von Willebrand fires
    const vw = generatePrescription({ conditions: { active: ['anxiety'] }, state: {}, constraints: { availableTime: 45 }, safety: { vonWillebrand: true } });
    check('von willebrand warning fires', vw.safety.some(w => w.type === 'von_willebrand'));

    // Crisis short-circuits without crashing, and leads with the help
    const crisis = generatePrescription({ conditions: { active: ['ptsd'] }, state: { mode: 'crisis' }, constraints: { availableTime: 30 } });
    check('crisis mode returns one steady tone', crisis.crisis === true && crisis.frequency.hz === 528);
    check('crisis explanation leads with crisis resources', crisis.explanation.indexOf(CRISIS_RESOURCES) === 0 && /988/.test(crisis.explanation));

    // Walk: anxiety + intermediate -> Vortex
    const anx = generatePrescription({ conditions: { active: ['anxiety'], primary: 'anxiety' }, state: { energyLevel: 'good', mood: 'anxious' }, constraints: { availableTime: 45, experience: 'intermediate' } });
    check('anxiety -> Flying Star Vortex', anx.walk.name === 'Flying Star Vortex');

    // Duration: a short GUT session says what the usual range is
    const shortSess = generatePrescription({ conditions: { active: ['chronic_pain'], primary: 'chronic_pain' }, state: { energyLevel: 'good' }, constraints: { availableTime: 18, experience: 'intermediate' } });
    check('a short GUT session says the usual range', shortSess.duration.adequate === false && /20-45 min; a shorter session is fine/.test(shortSess.explanation));

    // Herbal pairing maps correctly
    check('herbal pairing for insomnia', /valerian/.test(getHerbalPairing('insomnia') || ''));

    const failed = results.filter(r => !r.pass);
    return { passed: results.length - failed.length, failed: failed.length, total: results.length, results };
  }

  // ─── EXPORTS ───
  const API = {
    generatePrescription,
    generateExplanation,
    applySafetyFilter,
    prioritizeConditions,
    selectWalk,
    evaluateAdaptation,
    getHerbalPairing,
    conditionLabel,
    claimWordsIn,
    selfTest,
    CONDITION_MAP,
    CONDITION_LABELS,
    ADAPTATION_RULES,
    URGENCY_SCORES,
    DURATION_LABELS,
    DURATION_NOTE,
    PRACTICE_NOTE,
    CRISIS_RESOURCES,
    HERB_CAUTION,
    HERBAL_TAG,
  };

  global.PrescriptionEngine = API;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
