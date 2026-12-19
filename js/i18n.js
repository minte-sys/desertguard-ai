/*
 * DesertGuard v0.7: English / Arabic strings for the new features (and the main navigation).
 * T(key, vars) returns the string in the current language; {name} placeholders are filled from vars.
 * Elements with data-i18n="key" get their text replaced on load and when the language changes.
 * Arabic has not yet been checked by a native speaker (see docs/limitations.md).
 */
(function (root) {
  const EN = {
    lang: 'العربية', langLabel: 'اقرأ بالعربية',
    nav_home: 'Home', nav_check: 'Mission', nav_reports: 'Report', nav_history: 'Journey',
    dir_N: 'north', dir_NE: 'north-east', dir_E: 'east', dir_SE: 'south-east', dir_S: 'south', dir_SW: 'south-west', dir_W: 'west', dir_NW: 'north-west',
    windNow: 'Now: wind from the {from}, blowing toward the {toward}', mayBeOld: 'may be out of date',

    // Forgotten Object Challenge
    ch_btn: 'Can you spot what others miss?', ch_btnSub: '8-second challenge · about 1 minute',
    ch_title: 'The Forgotten Object Challenge', ch_eyebrow: 'Practice · not a cleanup record',
    ch_intro: 'This campsite looks clean. It is not. You have 8 seconds to tap every piece of rubbish you can see.',
    ch_untimed: 'Play without a timer (easier on a small screen or with a screen reader)',
    ch_start: 'Start round {n}', ch_done: 'I’m done', ch_time: '{s} s', ch_found: '{n} found',
    ch_kbd: 'Keyboard: arrow keys move the target, Enter taps. Shift + arrows moves faster.',
    ch_sceneLabel: 'Campsite scene, round {n}. Tap the rubbish you can see.',
    ch_hit: 'Found: {what}', ch_miss: 'Nothing there', ch_already: 'Already found',
    ch_resultTitle: 'Round {n}: you found {f} of {t}',
    ch_r_found: 'found', ch_r_missed: 'missed', ch_r_pct: 'of objects', ch_r_w: 'of the hazard weight', ch_r_hi: 'high-priority hazards missed (bags, rope, glass)',
    ch_why: 'Why the ones you missed matter', ch_noneMissed: 'You found everything. Most people don’t on the first try.',
    ch_strategyTitle: 'Before round 2: a better way to search', ch_s1: 'Scan in strips: left to right, then step closer.', ch_s2: 'Look for straight lines and shine. Sand has neither, rope and film do.',
    ch_s3: 'Look twice next to stones and pebbles. Caps and butts hide among them.', ch_s4: 'Crouch low. Clear plastic shows up against the light.',
    ch_round2: 'Try round 2 (different scene)', ch_again: 'Play again', ch_compareTitle: 'Your two rounds',
    ch_compare: 'Round 1: {f1} of {t1} ({w1}% of hazard weight). Round 2: {f2} of {t2} ({w2}% of hazard weight).',
    ch_compareNote: 'Different scenes of similar difficulty, so this is a practice comparison, not a scientific test. Results stay on this screen and are never counted as cleanup impact.',
    ch_legend: 'Objects were placed and marked by hand, not by AI.', ch_toMission: 'Now check your real camp',
    ch_close: 'Back to home',

    // mission level
    lv_title: 'Choose your mission', lv_full: 'Full Guardian Mission', lv_fullSub: 'Four stops, the Last Lift, the downwind stop and the photo hazard view. About 10 minutes. Earns the Desert Legacy Card.',
    lv_quick: 'Quick Check', lv_quickSub: 'Before and after photo, counts and the safety questions. About 3 minutes. Gives a Quick Check record, not the Legacy Card.',
    lv_badgeQuick: 'Quick Check', lv_badgeFull: 'Full Guardian Mission', lv_badgeStd: 'Four-stop mission',
    lv_quickDone: 'Quick Check: no visible waste recorded in the submitted check',

    // Last Lift
    lift_eyebrow: 'Before you leave · The Last Lift', lift_title: 'What was underneath your camp?',
    lift_raml: 'You checked around your camp. Now let’s check what was underneath it.',
    lift_help: 'Once your gear is packed, tap each item in the picture to lift it, then look at that real spot on the ground. The rubbish in the picture is only an example.',
    lift_checked: 'Checked underneath', lift_unused: 'Not used', lift_undo: 'Undo',
    lift_found: 'Found anything under your gear?', lift_done: 'The Last Lift is done', lift_need: 'Check under each item, or mark it “not used”.',
    lift_example: 'Example only: these drawings are not your camp.',

    // Fifth stop
    w_eyebrow: 'Stop 5 · The invisible fifth stop', w_title: 'Where did the wind take it?',
    w_raml: 'Wait! We checked where you camped. But did we check where the wind might have taken your rubbish?',
    w_help: 'Light rubbish blows away from where the wind comes from. Walk a short way in the shaded direction, staying within sight of your camp.',
    w_source_forecast: 'Forecast for {place}: wind from the {from} ({fromDeg}°), so light rubbish moves toward the {toward}.',
    w_source_manual: 'You said the wind comes from the {from}, so light rubbish moves toward the {toward}.',
    w_stale: 'This forecast is saved from {when} and may be out of date. Check the real wind (flags, sand, smoke) and change it below if needed.',
    w_noforecast: 'No forecast for this hour. Tell us where the wind comes from.',
    w_pick: 'Where is the wind coming FROM? (feel it on your face, or watch sand and flags)', w_unknown: 'I can’t tell',
    w_safety: 'Stay within sight of your camp and car. Never walk onto roads, private land, fenced areas or steep dune faces. This is a suggested search area, not a prediction of where rubbish landed.',
    w_look: 'Look for the light things first:', w_found: 'Found anything downwind?', w_searched: 'Searched downwind', w_skip: 'Skip this stop', w_skipWhy: 'Why are you skipping it?',
    w_doneS: 'Downwind search done', w_skippedS: 'Skipped: {why}', w_mapLabel: 'Suggested downwind search area, toward the {toward}',
    w_mapNote: 'Sketch map, north is up. Not GPS.', w_useLoc: 'Use forecast for my location (sends rounded location to Open-Meteo)',

    // finds widget
    f_pickedUp: 'picked up', f_still: 'still there', f_add: 'Add one {what}', f_sub: 'Remove one {what}',
    f_note: 'Only count things you did not count in your first survey. They are recorded separately, so nothing is counted twice.',

    // AI blind spots
    ai_aTitle: 'A · What AI noticed', ai_bTitle: 'B · What AI may have missed', ai_none: 'The AI did not suggest anything in this photo.',
    ai_accept: 'Accept', ai_reject: 'Reject', ai_correct: 'Change type', ai_conf: '{p}% confidence',
    ai_bHelp: 'This AI was never trained on these, so it cannot see them. Look at your photo and the real ground, then tick each one you checked.',
    ai_bAdd: 'I found more', ai_summary: 'AI suggested {s}. You accepted {a}, rejected {r}, corrected {c}, and found {h} more yourself ({hh} high-priority).',
    ai_unavailable: 'AI is not available right now (offline, blocked or declined). The blind-spot checklist still works.',
    ai_checked: 'Checked',

    // Hazard view
    hv_title: 'Wildlife Hazard View', hv_original: 'Original', hv_hazard: 'Hazard view', hv_help: 'Tap your photo to mark a piece of rubbish, then choose what it is.',
    hv_pick: 'What is it?', hv_cancel: 'Cancel', hv_delete: 'Delete marker', hv_move: 'Move', hv_undo: 'Undo', hv_list: 'Marked on the photo',
    hv_why: 'Why it matters', hv_compare: 'Drag to compare before and after', hv_note: 'Colours show the provisional hazard weight (red = highest). This is not how a camel sees and not a validated risk prediction.',
    hv_sync: '{m} marked on the photo, {c} counted', hv_raised: 'Count raised to match your markers.', hv_empty: 'No markers yet.',
    hv_progress: 'Items: {ip} removed. Hazard weight: {hp} removed.', hv_warnHi: 'Most items are gone, but a high-priority hazard is still there.',
    hv_hi: 'high', hv_mid: 'medium', hv_lo: 'lower', hv_marker: '{what}, {level} hazard, marker {n}',

    // Second pair of eyes
    e_title: 'Second Pair of Eyes', e_raml: 'Could someone else spot something we missed?',
    e_help: 'Hand the phone to someone in your group. Your answers will be hidden while they look. It takes about a minute.',
    e_hand: 'Hand the phone over', e_solo: 'I’m camping alone', e_soloHelp: 'Do a slow 60-second re-scan scanning in strips, then record anything new.',
    e_screenTitle: 'Your turn: what is still on the ground?', e_screenHelp: 'Walk the camp for about a minute. Count only what you can still see now.',
    e_finish: 'Done, hand the phone back', e_cmpTitle: 'Comparing what you both saw', e_you: 'First check', e_them: 'Second check',
    e_agree: 'Same', e_more: 'They saw more', e_fewer: 'They saw fewer: take another look',
    e_resPicked: 'Picked it up now', e_resStill: 'Still there', e_resSame: 'Same item / not rubbish', e_resolved: 'Resolved', e_unresolved: 'Needs a decision',
    e_allDone: 'All differences resolved.', e_skip: 'Skip the second check', e_soloDone: 'Solo re-scan done',
    e_reportSingle: 'Single-person inspection', e_reportGroup: 'Checked again by a second person',

    // results
    r_baseline: 'From your first count', r_extra: 'Found later', r_extraLine: '{n} more items found during the mission ({p} picked up, {s} still there).',
    r_final: 'Still on the ground now', r_level: 'Inspection level', r_stages: 'Extra stages',
    r_liftDone: 'Last Lift done', r_fifthDone: 'Downwind stop searched', r_fifthSkip: 'Downwind stop skipped ({why})', r_eyesGroup: 'Second person checked: {n} differences, {u} unresolved', r_eyesSolo: 'Solo re-scan',
    r_noBaseline: 'Hazard reduction is calculated only from your first count, so items found later never inflate it.',
    sh_bag: 'Bag / film', sh_rope: 'Rope', sh_cap: 'Cap', sh_wrap: 'Wrapper', sh_glass: 'Glass', sh_butt: 'Cigarette butt', sh_bottle: 'Bottle', sh_foam: 'Foam cup', sh_can: 'Can', sh_peg: 'Tent peg'
  };
  const AR = {
    lang: 'English', langLabel: 'Read in English',
    nav_home: 'الرئيسية', nav_check: 'المهمة', nav_reports: 'بلاغ', nav_history: 'رحلتي',
    dir_N: 'الشمال', dir_NE: 'الشمال الشرقي', dir_E: 'الشرق', dir_SE: 'الجنوب الشرقي', dir_S: 'الجنوب', dir_SW: 'الجنوب الغربي', dir_W: 'الغرب', dir_NW: 'الشمال الغربي',
    windNow: 'الآن: الرياح تهب من {from} باتجاه {toward}', mayBeOld: 'قد تكون قديمة',

    ch_btn: 'هل تستطيع رؤية ما يفوت الآخرين؟', ch_btnSub: 'تحدي ٨ ثوانٍ · دقيقة تقريباً',
    ch_title: 'تحدي الأشياء المنسية', ch_eyebrow: 'تدريب · ليس سجل تنظيف',
    ch_intro: 'يبدو هذا المخيم نظيفاً، لكنه ليس كذلك. لديك ٨ ثوانٍ لتلمس كل قطعة نفايات تراها.',
    ch_untimed: 'العب بدون مؤقت (أسهل على الشاشات الصغيرة أو مع قارئ الشاشة)',
    ch_start: 'ابدأ الجولة {n}', ch_done: 'انتهيت', ch_time: '{s} ث', ch_found: 'وجدت {n}',
    ch_kbd: 'لوحة المفاتيح: الأسهم تحرك الهدف، وEnter للّمس. Shift مع الأسهم للتحرك أسرع.',
    ch_sceneLabel: 'مشهد مخيم، الجولة {n}. المس النفايات التي تراها.',
    ch_hit: 'وجدت: {what}', ch_miss: 'لا شيء هنا', ch_already: 'وجدتها من قبل',
    ch_resultTitle: 'الجولة {n}: وجدت {f} من {t}',
    ch_r_found: 'وجدت', ch_r_missed: 'فاتتك', ch_r_pct: 'من الأشياء', ch_r_w: 'من وزن الخطورة', ch_r_hi: 'مخاطر عالية فاتتك (أكياس، حبال، زجاج)',
    ch_why: 'لماذا تهم الأشياء التي فاتتك', ch_noneMissed: 'وجدت كل شيء. معظم الناس لا يفعلون ذلك في المحاولة الأولى.',
    ch_strategyTitle: 'قبل الجولة الثانية: طريقة أفضل للبحث', ch_s1: 'امسح على شكل شرائط: من اليسار إلى اليمين، ثم تقدّم خطوة.', ch_s2: 'ابحث عن الخطوط المستقيمة واللمعان. الرمل لا يملكهما، أما الحبال والبلاستيك فنعم.',
    ch_s3: 'انظر مرتين بجانب الحجارة والحصى. الأغطية وأعقاب السجائر تختبئ بينها.', ch_s4: 'انخفض قليلاً. البلاستيك الشفاف يظهر عندما يكون الضوء خلفه.',
    ch_round2: 'جرّب الجولة الثانية (مشهد مختلف)', ch_again: 'العب مرة أخرى', ch_compareTitle: 'جولتاك',
    ch_compare: 'الجولة ١: {f1} من {t1} ({w1}٪ من وزن الخطورة). الجولة ٢: {f2} من {t2} ({w2}٪ من وزن الخطورة).',
    ch_compareNote: 'مشهدان مختلفان بصعوبة متقاربة، لذا هذه مقارنة تدريبية وليست اختباراً علمياً. تبقى النتائج على هذه الشاشة ولا تُحسب أبداً كأثر تنظيف.',
    ch_legend: 'وُضعت الأشياء وحُدّدت يدوياً، وليس بالذكاء الاصطناعي.', ch_toMission: 'الآن افحص مخيمك الحقيقي',
    ch_close: 'العودة إلى الرئيسية',

    lv_title: 'اختر مهمتك', lv_full: 'مهمة الحارس الكاملة', lv_fullSub: 'أربع محطات، والرفعة الأخيرة، ومحطة اتجاه الرياح، وعرض مخاطر الصورة. حوالي ١٠ دقائق. تمنحك بطاقة إرث الصحراء.',
    lv_quick: 'فحص سريع', lv_quickSub: 'صورة قبل وبعد، والعدّ، وأسئلة السلامة. حوالي ٣ دقائق. يعطيك سجل فحص سريع، وليس بطاقة الإرث.',
    lv_badgeQuick: 'فحص سريع', lv_badgeFull: 'مهمة الحارس الكاملة', lv_badgeStd: 'مهمة المحطات الأربع',
    lv_quickDone: 'فحص سريع: لم تُسجَّل نفايات ظاهرة في الفحص المقدَّم',

    lift_eyebrow: 'قبل المغادرة · الرفعة الأخيرة', lift_title: 'ماذا كان تحت مخيمك؟',
    lift_raml: 'فحصنا حول مخيمك. لنرَ الآن ماذا كان تحته.',
    lift_help: 'بعد حزم أغراضك، المس كل غرض في الصورة لرفعه، ثم انظر إلى المكان نفسه على الأرض الحقيقية. النفايات في الصورة مجرد مثال.',
    lift_checked: 'فحصت تحته', lift_unused: 'لم يُستخدم', lift_undo: 'تراجع',
    lift_found: 'هل وجدت شيئاً تحت أغراضك؟', lift_done: 'انتهت الرفعة الأخيرة', lift_need: 'افحص تحت كل غرض، أو علّمه «لم يُستخدم».',
    lift_example: 'مثال فقط: هذه الرسوم ليست مخيمك.',

    w_eyebrow: 'المحطة ٥ · المحطة الخامسة الخفية', w_title: 'إلى أين أخذتها الرياح؟',
    w_raml: 'انتظر! فحصنا مكان تخييمك. لكن هل فحصنا المكان الذي ربما حملت إليه الرياح نفاياتك؟',
    w_help: 'النفايات الخفيفة تبتعد عن الجهة التي تأتي منها الرياح. امشِ مسافة قصيرة في الاتجاه المظلّل، وابقَ على مرأى من مخيمك.',
    w_source_forecast: 'التوقعات لـ {place}: الرياح من {from} ({fromDeg}°)، لذلك تتحرك النفايات الخفيفة باتجاه {toward}.',
    w_source_manual: 'قلت إن الرياح تأتي من {from}، لذلك تتحرك النفايات الخفيفة باتجاه {toward}.',
    w_stale: 'هذه التوقعات محفوظة منذ {when} وقد تكون قديمة. تحقّق من الرياح الفعلية (الأعلام، الرمل، الدخان) وغيّرها بالأسفل إذا لزم.',
    w_noforecast: 'لا توجد توقعات لهذه الساعة. أخبرنا من أين تأتي الرياح.',
    w_pick: 'من أين تأتي الرياح؟ (اشعر بها على وجهك، أو راقب الرمل والأعلام)', w_unknown: 'لا أستطيع التحديد',
    w_safety: 'ابقَ على مرأى من مخيمك وسيارتك. لا تمشِ أبداً إلى الطرق أو الأراضي الخاصة أو المناطق المسيّجة أو منحدرات الكثبان الحادة. هذه منطقة بحث مقترحة، وليست توقعاً لمكان سقوط النفايات.',
    w_look: 'ابحث عن الأشياء الخفيفة أولاً:', w_found: 'هل وجدت شيئاً في اتجاه الرياح؟', w_searched: 'بحثت في اتجاه الرياح', w_skip: 'تخطَّ هذه المحطة', w_skipWhy: 'لماذا تتخطاها؟',
    w_doneS: 'تم البحث في اتجاه الرياح', w_skippedS: 'تم التخطي: {why}', w_mapLabel: 'منطقة البحث المقترحة باتجاه {toward}',
    w_mapNote: 'خريطة تقريبية، الشمال للأعلى. ليست GPS.', w_useLoc: 'استخدم توقعات موقعي (يُرسل موقعاً تقريبياً إلى Open-Meteo)',

    f_pickedUp: 'التقطتها', f_still: 'ما زالت هناك', f_add: 'أضف واحدة: {what}', f_sub: 'أنقص واحدة: {what}',
    f_note: 'احسب فقط ما لم تحسبه في مسحك الأول. تُسجَّل منفصلة، فلا يُحسب شيء مرتين.',

    ai_aTitle: 'أ · ما لاحظه الذكاء الاصطناعي', ai_bTitle: 'ب · ما قد يكون فاته', ai_none: 'لم يقترح الذكاء الاصطناعي أي شيء في هذه الصورة.',
    ai_accept: 'قبول', ai_reject: 'رفض', ai_correct: 'غيّر النوع', ai_conf: 'ثقة {p}٪',
    ai_bHelp: 'لم يُدرَّب هذا النموذج على هذه الأنواع، لذلك لا يراها. انظر إلى صورتك وإلى الأرض الحقيقية، ثم ضع علامة على كل نوع فحصته.',
    ai_bAdd: 'وجدت المزيد', ai_summary: 'اقترح الذكاء الاصطناعي {s}. قبلت {a}، ورفضت {r}، وصحّحت {c}، ووجدت {h} بنفسك ({hh} عالية الخطورة).',
    ai_unavailable: 'الذكاء الاصطناعي غير متاح الآن (بلا إنترنت أو محجوب أو رفضته). قائمة النقاط العمياء ما زالت تعمل.',
    ai_checked: 'فحصت',

    hv_title: 'عرض مخاطر الحياة البرية', hv_original: 'الأصل', hv_hazard: 'عرض المخاطر', hv_help: 'المس صورتك لتعليم قطعة نفايات، ثم اختر نوعها.',
    hv_pick: 'ما هذا؟', hv_cancel: 'إلغاء', hv_delete: 'احذف العلامة', hv_move: 'انقل', hv_undo: 'تراجع', hv_list: 'العلامات على الصورة',
    hv_why: 'لماذا يهم', hv_compare: 'اسحب للمقارنة بين قبل وبعد', hv_note: 'الألوان تبيّن وزن الخطورة المؤقت (الأحمر هو الأعلى). هذه ليست طريقة رؤية الجمل، وليست توقعاً علمياً مُثبتاً للخطر.',
    hv_sync: '{m} معلَّمة على الصورة، {c} محسوبة', hv_raised: 'رُفع العدد ليطابق علاماتك.', hv_empty: 'لا توجد علامات بعد.',
    hv_progress: 'الأشياء: أُزيل {ip}. وزن الخطورة: أُزيل {hp}.', hv_warnHi: 'معظم الأشياء أُزيلت، لكن ما زال هناك خطر عالٍ.',
    hv_hi: 'عالية', hv_mid: 'متوسطة', hv_lo: 'أقل', hv_marker: '{what}، خطورة {level}، علامة {n}',

    e_title: 'عين ثانية', e_raml: 'هل يستطيع شخص آخر أن يرى شيئاً فاتنا؟',
    e_help: 'أعطِ الهاتف لشخص من مجموعتك. ستُخفى إجاباتك أثناء بحثه. يستغرق ذلك دقيقة تقريباً.',
    e_hand: 'أعطِ الهاتف', e_solo: 'أخيّم وحدي', e_soloHelp: 'أعد المسح ببطء لمدة ٦٠ ثانية على شكل شرائط، ثم سجّل أي شيء جديد.',
    e_screenTitle: 'دورك: ماذا بقي على الأرض؟', e_screenHelp: 'امشِ في المخيم لمدة دقيقة تقريباً. احسب فقط ما تراه الآن.',
    e_finish: 'انتهيت، أعد الهاتف', e_cmpTitle: 'مقارنة ما رآه كل منكما', e_you: 'الفحص الأول', e_them: 'الفحص الثاني',
    e_agree: 'متطابق', e_more: 'رأى أكثر', e_fewer: 'رأى أقل: انظر مرة أخرى',
    e_resPicked: 'التقطتها الآن', e_resStill: 'ما زالت هناك', e_resSame: 'نفس الشيء / ليست نفايات', e_resolved: 'تم الحسم', e_unresolved: 'يحتاج قراراً',
    e_allDone: 'تم حسم كل الاختلافات.', e_skip: 'تخطَّ الفحص الثاني', e_soloDone: 'انتهت إعادة المسح الفردية',
    e_reportSingle: 'فحص من شخص واحد', e_reportGroup: 'فحصه شخص ثانٍ مرة أخرى',

    r_baseline: 'من عدّك الأول', r_extra: 'وُجد لاحقاً', r_extraLine: 'وُجدت {n} أشياء إضافية أثناء المهمة (التُقط {p}، وبقي {s}).',
    r_final: 'ما زال على الأرض الآن', r_level: 'مستوى الفحص', r_stages: 'مراحل إضافية',
    r_liftDone: 'تمت الرفعة الأخيرة', r_fifthDone: 'تم البحث في اتجاه الرياح', r_fifthSkip: 'تم تخطي محطة الرياح ({why})', r_eyesGroup: 'فحص شخص ثانٍ: {n} اختلافات، {u} غير محسومة', r_eyesSolo: 'إعادة مسح فردية',
    r_noBaseline: 'يُحسب انخفاض الخطورة من عدّك الأول فقط، فالأشياء التي تُوجد لاحقاً لا تضخّمه أبداً.',
    sh_bag: 'كيس', sh_rope: 'حبل', sh_cap: 'غطاء', sh_wrap: 'غلاف', sh_glass: 'زجاج', sh_butt: 'عقب سيجارة', sh_bottle: 'قارورة', sh_foam: 'كوب فلين', sh_can: 'علبة', sh_peg: 'وتد خيمة'
  };
  // Arabic names for categories come from the hazard config (cat.ar); reasons and lift items here:
  const AR_EXTRA = {
    'Wind was calm today': 'كانت الرياح هادئة اليوم', 'Downwind is a road, fence or unsafe ground': 'اتجاه الرياح نحو طريق أو سياج أو أرض غير آمنة',
    'Could not search safely (dark, terrain, traffic)': 'لم أستطع البحث بأمان (ظلام، تضاريس، سيارات)', 'Already searched as part of another stop': 'بحثت هناك ضمن محطة أخرى',
    'Picnic mat or rug': 'حصيرة أو سجادة', 'Camping chairs': 'كراسي التخييم', 'Cooler box': 'صندوق التبريد', 'Tent floor': 'أرضية الخيمة', 'Equipment boxes': 'صناديق المعدات'
  };

  Object.assign(EN, {
    w_tag: 'Downwind', w_source_location: 'Forecast for your location: wind from the {from} ({fromDeg}°), so light rubbish moves toward the {toward}.',
    w_unknownHelp: 'Wind direction not known. Walk once around the edge of the camp, a few steps further out than before.',
    w_helpNoDir: 'Without a wind direction there is no shaded area. Pick a direction below, or walk once around the outside of the camp.',
    w_choose: 'Choose a reason', w_skipOk: 'Skip with this reason', w_skipNeed: 'Choose why you are skipping the downwind stop.',
    w_need: 'The downwind stop (stop 5) is not finished: search it, or skip it with a reason.',
    w_locAsk: 'Getting your rounded location (about 1 km)…', w_locFail: 'Could not get a forecast for your location. The Tal Moreeb forecast or your own direction still works.',
    w_ramlDone: 'Good. Light rubbish travels, and now you have checked where it goes. One last check: under your gear.',
    lift_lift: 'Lift and check', lift_ramlLook: 'Look at the real ground where it stood: caps, wrappers and filters hide there.',
    lift_ramlDone: 'You looked under everything. That is where most people forget to look.',
    raml_quickDone: 'Quick Check done: nothing left recorded. Next time, try the Full Guardian Mission: the wind and the ground under your gear hide things.',
    raml_stagesDone: 'Every stop is checked, even downwind and under your gear. Time for the final sweep.',
  });
  Object.assign(AR, {
    w_tag: 'باتجاه الريح', w_source_location: 'توقعات موقعك: الرياح من {from} ({fromDeg}°)، لذا تتحرك النفايات الخفيفة نحو {toward}.',
    w_unknownHelp: 'اتجاه الرياح غير معروف. امشِ مرة حول حافة المخيم، أبعد ببضع خطوات من قبل.',
    w_helpNoDir: 'بدون اتجاه للرياح لا توجد منطقة مظللة. اختر اتجاهاً أدناه، أو امشِ مرة حول محيط المخيم.',
    w_choose: 'اختر سبباً', w_skipOk: 'تخطَّ بهذا السبب', w_skipNeed: 'اختر سبب تخطي محطة اتجاه الرياح.',
    w_need: 'محطة اتجاه الرياح (المحطة ٥) لم تنتهِ: ابحث فيها أو تخطَّها مع ذكر السبب.',
    w_locAsk: 'جارٍ تحديد موقعك التقريبي (حوالي ١ كم)…', w_locFail: 'تعذر الحصول على توقعات لموقعك. ما زالت توقعات تل مرعب أو الاتجاه الذي تختاره تعمل.',
    w_ramlDone: 'أحسنت. النفايات الخفيفة تتنقل، والآن فحصت أين تذهب. فحص أخير: تحت أغراضك.',
    lift_lift: 'ارفع وافحص', lift_ramlLook: 'انظر إلى الأرض الحقيقية حيث كان: الأغطية والأغلفة وأعقاب السجائر تختبئ هناك.',
    lift_ramlDone: 'نظرت تحت كل شيء. هذا هو المكان الذي ينساه معظم الناس.',
    raml_quickDone: 'انتهى الفحص السريع: لا شيء مسجل متبقٍ. في المرة القادمة جرّب مهمة الحارس الكاملة: الرياح والأرض تحت أغراضك تخفي أشياء.',
    raml_stagesDone: 'فحصت كل المحطات، حتى اتجاه الرياح وتحت أغراضك. حان وقت الجولة الأخيرة.',
  });

  Object.assign(EN, {
    ai_accepted: 'Accepted as {what}', ai_corrected: 'Corrected to {what}', ai_rejected: 'Rejected: not litter', ai_suggests: 'Suggested type: {what}',
    ai_pickType: 'Choose the right type', ai_use: 'Use this type',
    ai_aNote: 'Accepting raises that count to at least the number shown. It never lowers a count and never adds the same objects twice. These are suggestions from a general-purpose model, not measured accuracy.',
    ai_bCount: '{n} of {t} blind-spot types checked.', hv_minMarkers: 'You marked {n} on the photo. Delete a marker first to count fewer.',
    hv_eyebrow: 'Look again · on your before photo', hv_change: 'Change type', hv_moving: 'Tap the new spot on the photo', hv_done: 'Done',
    hv_items: 'Items removed', hv_weight: 'Hazard weight removed', hv_beforeL: 'Before', hv_afterL: 'After', hv_photoAlt: 'Your before photo with hazard markers',
    e_eyebrow: 'Final check · optional', e_seen: 'still see', e_skipped: 'Second check skipped. The record will say it is a single-person inspection.', e_redo: 'Do the second check again',
    e_bothNone: 'Neither of you recorded any of these.', e_noAdd: 'The two checks are compared, never added together.',
    e_unresolvedN: '{n} difference(s) need a decision before you can finish.', e_ramlBack: 'Thanks for the second look! Let’s compare, and decide on anything that differs.',
    lv_quickNoCard: 'A Quick Check gives this record only. The Desert Legacy Card and badges need a full mission.', lv_quickTitle: 'Quick Check record',
    e_keepLooking: 'Keep looking: {s} s', e_canFinish: 'You can finish when you are ready.', e_overMinute: 'Over a minute: finish when you are done.',
  });
  Object.assign(AR, {
    ai_accepted: 'مقبول كـ {what}', ai_corrected: 'صُحّح إلى {what}', ai_rejected: 'مرفوض: ليست نفايات', ai_suggests: 'النوع المقترح: {what}',
    ai_pickType: 'اختر النوع الصحيح', ai_use: 'استخدم هذا النوع',
    ai_aNote: 'القبول يرفع العدد إلى الرقم المعروض على الأقل. لا يخفض أي عدد ولا يضيف الأشياء نفسها مرتين. هذه اقتراحات من نموذج عام، وليست دقة مقيسة.',
    ai_bCount: 'تم فحص {n} من {t} من الأنواع الخفية.', hv_minMarkers: 'وضعت {n} علامة على الصورة. احذف علامة أولاً لتعدّ أقل.',
    hv_eyebrow: 'انظر مجدداً · على صورة "قبل"', hv_change: 'غيّر النوع', hv_moving: 'المس المكان الجديد على الصورة', hv_done: 'تم',
    hv_items: 'القطع التي أُزيلت', hv_weight: 'وزن الخطورة الذي أُزيل', hv_beforeL: 'قبل', hv_afterL: 'بعد', hv_photoAlt: 'صورتك قبل التنظيف مع علامات الخطورة',
    e_eyebrow: 'فحص أخير · اختياري', e_seen: 'ما زلت أرى', e_skipped: 'تم تخطي الفحص الثاني. سيذكر السجل أنه فحص بشخص واحد.', e_redo: 'أعد الفحص الثاني',
    e_bothNone: 'لم يسجل أي منكما شيئاً من هذه.', e_noAdd: 'نقارن الفحصين ولا نجمعهما أبداً.',
    e_unresolvedN: '{n} اختلاف يحتاج إلى قرار قبل الإنهاء.', e_ramlBack: 'شكراً على النظرة الثانية! لنقارن ونقرر في أي اختلاف.',
    lv_quickNoCard: 'الفحص السريع يعطي هذا السجل فقط. بطاقة إرث الصحراء والشارات تحتاج إلى مهمة كاملة.', lv_quickTitle: 'سجل الفحص السريع',
    e_keepLooking: 'واصل البحث: {s} ث', e_canFinish: 'يمكنك الإنهاء عندما تكون جاهزاً.', e_overMinute: 'أكثر من دقيقة: أنهِ عندما تنتهي.',
  });
  Object.assign(EN, { tod_label: 'Scene light', tod_btnAuto: 'Now', tod_morning: 'Morning', tod_afternoon: 'Afternoon', tod_sunset: 'Sunset', tod_night: 'Night',
    tod_auto: 'Scene light follows UAE time: {tod}.', tod_previewing: 'Preview: {tod}. Picture only; no mission time changes.' });
  Object.assign(AR, { tod_label: 'إضاءة المشهد', tod_btnAuto: 'الآن', tod_morning: 'الصباح', tod_afternoon: 'العصر', tod_sunset: 'الغروب', tod_night: 'الليل',
    tod_auto: 'إضاءة المشهد تتبع توقيت الإمارات: {tod}.', tod_previewing: 'معاينة: {tod}. الصورة فقط، ولا يتغير أي وقت في المهمة.' });
  const RAT_AR = {
    bag: 'كانت الأكياس البلاستيكية المادة الرئيسية في الكتل البلاستيكية في معدة الإبل (إريكسن وزملاؤه ٢٠٢١).',
    rope: 'ذُكرت الحبال مع الأكياس كمادة رئيسية في تلك الكتل (إريكسن وزملاؤه ٢٠٢١)، وقد تلتف حول الأرجل.',
    glass: 'يجرح الحيوانات والناس، وقد يخفيه الرمل.', wrap: 'بلاستيك رقيق برائحة الطعام يجذب الحيوانات.',
    foam: 'يتكسر إلى قطع خفيفة تحملها الرياح وقد تؤكل.', cap: 'صغيرة بما يكفي لتُبتلع كاملة.',
    peg: 'خطر الثقب، وغالباً تُدفن وتُنسى.', can: 'حواف حادة، وخطر البلع والجرح.',
    bottle: 'أجزاء القوارير من المواد البلاستيكية التي وُجدت، والقوارير تتفتت مع الوقت.', tray: 'بقايا الطعام تجذب الحيوانات، والقصدير يتمزق إلى قطع حادة.',
    coal: 'خطر الحروق وهو ساخن، ويبقى الرماد والفحم على السطح.', food: 'يجذب الحيوانات إلى المكان وإلى أي بلاستيك قريب.',
    butt: 'فلاتر بلاستيكية فيها بقايا سامة، وصغيرة.'
  };
  Object.assign(EN, {
    cmp_altAfter: 'Your after photo, exactly as taken', cmp_altBefore: 'Your before photo, exactly as taken', cmp_label: 'Compare before and after photos',
    cmp_value: '{p}% of the before photo shown', cmp_note: 'Both photos are shown exactly as you took them. The slider only hides part of one; nothing is edited or cleaned up.',
    cmp_items: 'Items recorded', cmp_chi: 'Camel Hazard Index', cmp_later: 'Found in later searches',
    rp_btn: 'Watch the illustrated replay', rp_btnNote: 'About 12 seconds, drawn from your saved record. Not photographic evidence.',
    rp_title: 'Your inspection, replayed', rp_label: 'Illustrated reconstruction from your saved record, not evidence', rp_labelShort: 'Illustration',
    rp_intro: 'This replay is drawn from your saved record. It is an illustration, not a photo of your campsite.',
    rp_stop: 'Stop {n}, {a}:', rp_photo: 'photographed.', rp_na: 'marked not applicable, with a reason.', rp_notDone: 'not checked.',
    rp_area_tent: 'tent and seating area', rp_area_cooking: 'cooking area', rp_area_ground: 'surrounding ground', rp_area_perimeter: 'campsite perimeter',
    rp_before: 'At the start you recorded {n} items. Camel Hazard Index {c}.', rp_after: 'After cleaning you recorded {n} items. Camel Hazard Index {c}.',
    rp_fifth: 'Downwind search done, where the wind carries litter. Extra items found there: {n}.', rp_fifthNot: 'The downwind search was not finished.',
    rp_extra: 'Extra items from the special searches: {n} ({p} picked up, {s} still there).',
    rp_chi: 'Camel Hazard Index: {a} at the start, {b} at the end.',
    rp_end_complete: 'Nothing left recorded and no safety hazard. Raml looks out over the dunes.',
    rp_end_waste_remains: 'Some waste is still recorded. Raml waits for the last pieces to go.',
    rp_end_incomplete: 'Some evidence is missing, so this is a summary, not a cleanup record.',
    rp_skip: 'Skip', rp_again: 'Replay', rp_close: 'Close',
    fn_title: 'Mission complete', fn_line1: 'You came as a visitor.', fn_line2: 'You left as a guardian.', fn_continue: 'See my Legacy Card',
    fn_card: 'Your Desert Legacy Card is ready below. It rewards a complete, honest inspection, not the amount of waste found.',
    gd_title: 'How to earn the Desert Legacy Card', gd_quick: 'Quick Check does not give a Legacy Card. Run a Full Guardian Mission next time to earn one.',
    gd_waste: 'Pick up what is still recorded, then run a new inspection. The card is given when nothing is left recorded.',
    s2h_eyebrow: 'Your next step', s2h_title: 'Choose a stop on the map', s2h_text: 'Raml walks to the stop you choose and its task opens here. Each stop needs its own photo, or “not applicable” with a reason.',
    gd_safety: 'Deal with the safety hazard first, following the advice above.', gd_incomplete: 'Add the missing evidence listed above, then finish again.'
  });
  Object.assign(AR, {
    cmp_altAfter: 'صورتك بعد التنظيف كما التقطتها', cmp_altBefore: 'صورتك قبل التنظيف كما التقطتها', cmp_label: 'قارن بين صورتي قبل وبعد',
    cmp_value: 'يظهر {p}% من صورة قبل', cmp_note: 'تظهر الصورتان كما التقطتهما تمامًا. المنزلق يخفي جزءًا من إحداهما فقط، ولا يُعدَّل أو يُنظَّف شيء.',
    cmp_items: 'القطع المسجّلة', cmp_chi: 'مؤشر خطر الإبل', cmp_later: 'وُجد في عمليات البحث اللاحقة',
    rp_btn: 'شاهد الإعادة المصوّرة', rp_btnNote: 'نحو ١٢ ثانية، مرسومة من سجلك المحفوظ. ليست دليلًا مصوّرًا.',
    rp_title: 'إعادة فحصك', rp_label: 'إعادة رسم توضيحية من سجلك المحفوظ، وليست دليلًا', rp_labelShort: 'رسم توضيحي',
    rp_intro: 'هذه الإعادة مرسومة من سجلك المحفوظ. إنها رسم توضيحي، وليست صورة لمخيمك.',
    rp_stop: 'المحطة {n}، {a}:', rp_photo: 'تم تصويرها.', rp_na: 'عُلّمت بأنها لا تنطبق، مع ذكر السبب.', rp_notDone: 'لم تُفحص.',
    rp_area_tent: 'منطقة الخيمة والجلوس', rp_area_cooking: 'منطقة الطبخ', rp_area_ground: 'الأرض المحيطة', rp_area_perimeter: 'حدود المخيم',
    rp_before: 'في البداية سجّلت {n} قطعة. مؤشر خطر الإبل {c}.', rp_after: 'بعد التنظيف سجّلت {n} قطعة. مؤشر خطر الإبل {c}.',
    rp_fifth: 'اكتمل البحث في اتجاه الريح حيث تحمل الريح النفايات. القطع الإضافية التي وُجدت هناك: {n}.', rp_fifthNot: 'لم يكتمل البحث في اتجاه الريح.',
    rp_extra: 'القطع الإضافية من عمليات البحث الخاصة: {n} (التُقط منها {p}، وبقي {s}).',
    rp_chi: 'مؤشر خطر الإبل: {a} في البداية، و{b} في النهاية.',
    rp_end_complete: 'لم يبقَ شيء مسجّل ولا يوجد خطر على السلامة. رمل ينظر إلى الكثبان.',
    rp_end_waste_remains: 'ما زالت بعض النفايات مسجّلة. رمل ينتظر رفع آخر القطع.',
    rp_end_incomplete: 'بعض الأدلة ناقصة، لذلك هذا ملخص وليس سجل تنظيف.',
    rp_skip: 'تخطَّ', rp_again: 'أعد التشغيل', rp_close: 'إغلاق',
    fn_title: 'اكتملت المهمة', fn_line1: 'جئت زائرًا.', fn_line2: 'وغادرت حارسًا.', fn_continue: 'اعرض بطاقة الإرث',
    fn_card: 'بطاقة إرث الصحراء جاهزة في الأسفل. إنها تكافئ فحصًا كاملًا وصادقًا، لا كمية النفايات التي وُجدت.',
    gd_title: 'كيف تحصل على بطاقة إرث الصحراء', gd_quick: 'الفحص السريع لا يمنح بطاقة إرث. نفّذ مهمة الحارس الكاملة في المرة القادمة للحصول عليها.',
    gd_waste: 'التقط ما زال مسجّلًا، ثم نفّذ فحصًا جديدًا. تُمنح البطاقة عندما لا يبقى شيء مسجّل.',
    s2h_eyebrow: 'خطوتك التالية', s2h_title: 'اختر محطة على الخريطة', s2h_text: 'يمشي رمل إلى المحطة التي تختارها وتُفتح مهمتها هنا. تحتاج كل محطة إلى صورتها الخاصة، أو «لا ينطبق» مع ذكر السبب.',
    gd_safety: 'تعامل مع خطر السلامة أولًا، باتباع النصيحة أعلاه.', gd_incomplete: 'أضف الأدلة الناقصة المذكورة أعلاه، ثم أنهِ الفحص مرة أخرى.'
  });
  let lang = 'en';
  try { const s = localStorage.getItem('dg.lang'); if (s === 'ar' || s === 'en') lang = s; } catch (e) {}
  try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'ar' || q === 'en') lang = q; } catch (e) {}
  function T(key, vars) {
    let s = (lang === 'ar' ? AR[key] : EN[key]); if (s == null) s = EN[key] != null ? EN[key] : key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? (lang === 'ar' ? arNum(vars[k]) : vars[k]) : m);
    return s;
  }
  const arNum = v => typeof v === 'number' || /^\d+$/.test(String(v)) ? String(v) : v;  // keep Western digits for numbers (common in UAE, easier to read outdoors)
  /** A fixed English phrase from config (reasons, item names) in the current language. */
  function TX(en) { return lang === 'ar' && AR_EXTRA[en] ? AR_EXTRA[en] : en; }
  /** Category name in the current language. */
  function catName(cat) { return lang === 'ar' && cat.ar ? cat.ar : cat.en; }
  /** Why a category matters, in the current language. */
  function rationale(cat) { return lang === 'ar' && RAT_AR[cat.id] ? RAT_AR[cat.id] : cat.rationale; }
  function apply(rootEl) {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    (rootEl || document).querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T(el.dataset.i18n); });
    (rootEl || document).querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = T(el.dataset.i18nHtml); });
    (rootEl || document).querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', T(el.dataset.i18nAria)); });
  }
  function setLang(l) { lang = l === 'ar' ? 'ar' : 'en'; try { localStorage.setItem('dg.lang', lang); } catch (e) {} apply(); document.dispatchEvent(new CustomEvent('dg:lang', { detail: lang })); }
  root.DGI18n = { T, TX, catName, rationale, apply, setLang, get lang() { return lang; }, EN, AR };
  if (typeof module !== 'undefined') module.exports = root.DGI18n;
})(typeof window !== 'undefined' ? window : globalThis);
