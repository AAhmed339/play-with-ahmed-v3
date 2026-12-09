/* اللغة: عربي (الأصل) أو إنجليزي.
   في الوضع الإنجليزي تُترجم نصوص الواجهة عند ظهورها على الشاشة، وتبقى محتويات الأسئلة كما هي.
   القاعدة: يُترجم النص فقط إذا غطّاه القاموس بالكامل، فلا تظهر جمل نصف مترجمة. */
'use strict';
(() => {
  const KEY = 'pwa3:lang';
  const lang = (() => { try { return localStorage.getItem(KEY) || 'ar'; } catch { return 'ar'; } })();
  window.LANG = lang;
  window.setLang = l => { try { localStorage.setItem(KEY, l); } catch { } location.reload(); };
  const root = document.documentElement;
  if (lang === 'en') { root.lang = 'en'; root.dir = 'ltr'; root.classList.add('en'); }

  /* زر تبديل اللغة في الشريط العلوي */
  const addToggle = () => {
    const tools = document.querySelector('.topbar .tools'); if (!tools || tools.querySelector('.langbtn')) return;
    const b = document.createElement('button');
    b.className = 'icon langbtn'; b.type = 'button';
    b.textContent = lang === 'en' ? 'ع' : 'EN';
    b.title = lang === 'en' ? 'العربية' : 'English'; b.setAttribute('aria-label', b.title);
    b.onclick = () => window.setLang(lang === 'en' ? 'ar' : 'en');
    tools.prepend(b);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToggle); else addToggle();
  if (lang !== 'en') return;

  const D = {
    // عام
    'العب مع أحمد': 'Play with Ahmed', 'العب مع أحمد — الإصدار الثالث': 'Play with Ahmed', 'العب مع أحمد — اللعب الجماعي': 'Play with Ahmed — Online',
    'الرئيسية': 'Home', 'رجوع': 'Back', '→ رجوع': '← Back', 'التالي ←': 'Next →', 'السؤال التالي ←': 'Next question →', 'الجولة التالية ←': 'Next round →',
    'الدور التالي ←': 'Next turn →', 'نعم': 'Yes', 'إلغاء': 'Cancel', 'إغلاق': 'Close', 'ابدأ': 'Start', 'أرسل': 'Send', 'دخول': 'Join', 'خروج': 'Leave',
    'الصوت': 'Sound', 'ملء الشاشة': 'Fullscreen', 'تراجع': 'Undo', 'تراجع عن آخر نقطة': 'Undo last point', 'الإعدادات': 'Settings', 'الفرق والإعدادات': 'Teams & settings',
    'إنقاص': 'Minus', 'زيادة': 'Plus', 'النقاط': 'Points', 'نقطة': 'point', 'نقاط': 'points', 'المجموع': 'Total', 'المشارك': 'Player', 'النتيجة': 'Results',
    'النتيجة النهائية': 'Final results', 'نقاط هذه اللعبة': 'Points this game', 'جولة جديدة': 'New round', 'جولة جديدة ▶': 'New round ▶', 'العب مرة أخرى': 'Play again',
    'العودة للغرفة': 'Back to room', 'السؤال': 'Question', 'من': 'of', 'الجولة': 'Round', 'الدور': 'Turn', 'الدور:': 'Turn:', 'دور': 'Turn', 'لعبة': 'games',
    'سهل': 'Easy', 'متوسط': 'Medium', 'صعب': 'Hard', 'الكل': 'All', 'المستوى': 'Level', 'المهلة': 'Time limit', 'عدد الأسئلة': 'Questions', 'عدد الجولات': 'Rounds',
    'التصنيف': 'Category', 'التصنيف:': 'Category:', 'الفئة': 'Category', 'الإجابة:': 'Answer:', 'إجابة': 'Answer', 'إجابتك': 'Your answer', 'اكتب إجابتك': 'Type your answer',
    'صح': 'True', 'خطأ': 'False', 'صحيح ✔': 'Correct ✔', 'خطأ ✘': 'Wrong ✘', 'تحقّق': 'Check', 'تخطٍّ': 'Skip', 'اكشف': 'Reveal', 'اكشف الآن': 'Reveal now',
    'اكشف النتائج': 'Show results', 'إظهار الإجابة': 'Show answer', 'كشف الكل': 'Reveal all', 'اعتمد ✔': 'Confirm ✔', 'مرفوضة': 'Rejected',
    'ث': 's', 'ث ✓': 's ✓', 'د': 'min', 'ثانية': 'seconds', 'ثانية.': 'seconds.', 'دقيقة': '1 minute', 'دقيقتان': '2 minutes', '3 دقائق': '3 minutes',
    'فريق': 'Team', 'الفريق': 'Team', 'فرق': 'Teams', 'الفرق': 'Teams', 'لاعب': 'Player', 'اللاعب': 'Player', 'اللاعبين': 'players', 'لاعبَين': 'two players', 'فريقين': 'two teams',
    'فريقان': '2 teams', 'لاعبان': '2 players', 'اللاعبون': 'Players', 'الأزرق': 'Blue', 'الأحمر': 'Red', 'الأخضر': 'Green', 'البرتقالي': 'Orange', 'البنفسجي': 'Purple', 'الفيروزي': 'Teal',
    'فريق الأزرق': 'Team Blue', 'فريق الأحمر': 'Team Red', 'فريق الأخضر': 'Team Green', 'فريق البرتقالي': 'Team Orange', 'فريق البنفسجي': 'Team Purple', 'فريق الفيروزي': 'Team Teal',
    'بقية اللاعبين': 'the other players', 'كل اللاعبين': 'all players', 'جميع اللاعبين': 'all players', 'اللاعبين الآخرين': 'the other players', 'بقية الفرق': 'the other teams',
    'كل الفرق': 'all teams', 'جميع الفرق': 'all teams', 'الفرق الأخرى': 'the other teams', 'فاز': 'won', 'فوز': 'Win', 'فوز!': 'Win!', 'ضد': 'vs',
    'انتهى الوقت': "Time's up", 'لا يوجد ما يُتراجع عنه': 'Nothing to undo', 'تم التراجع:': 'Undone:', 'تم ✓': 'Done ✓', 'تم الإخفاء ✓': 'Hidden ✓',
    'لا توجد أسئلة بهذه الإعدادات': 'No questions match these settings', 'انتهت أسئلة هذه المجموعة — بدأنا دورة جديدة بلا تكرار': 'All questions used — starting a fresh cycle',
    'متاح دون تكرار:': 'Unused available:', 'حسب الصعوبة 1–3': 'By difficulty 1–3', 'نقطة لكل سؤال': '1 point each',
    'نقطة لكل الفرق الأخرى': 'A point for every other team', 'نقطة لكل اللاعبين الآخرين': 'A point for every other player', '+1 لـ': '+1 to', 'نقطة لـ': 'Point to',
    // الرئيسية
    'منصة ألعاب جماعية عربية تعمل على شاشة واحدة — تلفاز أو جهاز عرض أو جوال يتنقل بين اللاعبين. بدون إنترنت، بدون حسابات، وبتحكيم آلي دقيق.': 'Arabic party games on one screen — a TV, a projector, or a phone passed around. No internet, no accounts, and precise automatic judging.',
    '📱 لعب جماعي: كل لاعب من جواله': '📱 Online: every player on their phone', 'النقاط محفوظة تلقائيًا على هذا الجهاز': 'Scores are saved on this device automatically',
    'دقة بالملّي ثانية': 'Millisecond precision', 'ثلاثة أنواع: من أسرع، خمّن الوقت، والسيف — بدقة الملّي ثانية.': 'Three modes: Fastest, Guess the time and The Sword — to the millisecond.', 'أوقف المؤقت عند الثانية المطلوبة دون أن تراه، وقدّر المدد الزمنية بإحساسك.': 'Stop the timer on the exact second without seeing it, and estimate durations by feel.',
    'لوحة خلايا سداسية؛ أجب عن سؤال الحرف واصنع طريقًا متصلًا بين ضفتيك.': 'A hexagon board: answer each letter’s question and build a connected path across.',
    'أسئلة، روابط، أمثال، مين أنا، إجابات الناس، الجاسوس، القنبلة والمزيد.': 'Quizzes, links, proverbs, Who Am I, Survey Says, the Spy, the Bomb and more.',
    'كشف الضغط المبكر': 'False-start detection', 'من يضغط أولًا؟ ترتيب دقيق بفوارق الملّي ثانية مع لوحة مفاتيح أو لمس متعدد.': 'Who presses first? Exact ranking to the millisecond, by keyboard or multi-touch.',
    'ألعاب لمّة أحمد': "Ahmed's Party games",
    // أسماء الألعاب ووصفها
    'تحدي الوقت': 'Time Challenge', 'لعبة الحروف': 'Letter Hive', 'لمّة أحمد': "Ahmed's Party", 'تحدي الأزرار': 'Buzzer Challenge', 'خلك مختلف': 'Be Different',
    'أسئلة عامة': 'General Quiz', 'صح أو خطأ': 'True or False', 'وش الرابط؟': "What's the Link?", 'كمّل المثل': 'Finish the Proverb', 'إسلاميات': 'Islamic Quiz',
    'مين أنا؟': 'Who Am I?', 'مسيرة لاعب': 'Player Career', 'قدّرها': 'Estimate It', 'أعلى أو أقل': 'Higher or Lower', 'إجابات الناس': 'Survey Says',
    'مين الجاسوس؟': "Who's the Spy?", 'بدون كلام': 'Charades', 'القنبلة': 'The Bomb',
    'فكّر مثل ما تبي، بس لا تفكّر مثل غيرك!': 'Think any way you like — just not like everyone else!',
    'اختيار من متعدد مع فرصة سرقة': 'Multiple choice with a steal chance', 'اختيار من متعدد للجميع': 'Multiple choice for everyone', 'قرار سريع: صح أم خطأ؟': 'Quick call: true or false?',
    'قرار سريع من الجوال': 'Quick call from your phone', 'أربع كلمات يجمعها شيء واحد': 'Four words, one link', 'أكمل المثل العربي': 'Complete the Arabic proverb',
    'أسئلة دينية بإجابة مفتوحة': 'Islamic questions, open answers', 'أسئلة دينية بإجابة مكتوبة': 'Islamic questions, typed answers', 'تلميحات تنكشف تدريجيًا': 'Clues revealed one by one',
    'خمّن اللاعب من أنديته': 'Guess the player from their clubs', 'الأقرب للرقم الصحيح يفوز': 'Closest number wins', 'هل الرقم الحقيقي أعلى أم أقل؟': 'Is the real number higher or lower?',
    'الرقم الحقيقي أعلى أم أقل؟': 'Is the real number higher or lower?', 'اكشفوا الإجابات الست': 'Uncover the six answers', 'سؤال مختلف لشخص واحد': 'One player gets a different question',
    'مثّلها بصمت': 'Act it out in silence', 'مرّر قبل أن تنفجر': 'Pass it before it blows', 'أسرع ضغطة من الجوال': 'Fastest press from your phone',
    'لوحة سداسية ودوري وأسرع ضغطة': 'Hex board, league and fastest buzz', 'أوقف عند الثانية المطلوبة، وقدّر المدد': 'Stop on the second, estimate durations',
    // القواعد
    'سؤال لكل فريق بالدور مع أربعة خيارات. الإجابة الخاطئة تمنح الفريق التالي فرصة سرقة بنقطة واحدة.': 'Each team takes a turn with four options. A wrong answer gives the next team a one-point steal.',
    'سؤال لكل لاعب بالدور مع أربعة خيارات. الإجابة الخاطئة تمنح اللاعب التالي فرصة سرقة بنقطة واحدة.': 'Each player takes a turn with four options. A wrong answer gives the next player a one-point steal.',
    'عبارة واحدة لكل فريق بالدور؛ اختر صح أو خطأ قبل انتهاء الوقت.': 'One statement per team in turn: pick true or false before time runs out.',
    'عبارة واحدة لكل لاعب بالدور؛ اختر صح أو خطأ قبل انتهاء الوقت.': 'One statement per player in turn: pick true or false before time runs out.',
    'أربع كلمات بينها رابط مشترك. للفريق صاحب الدور نقطتان، وإن أخطأ تنتقل الفرصة للفريق التالي بنقطة.': 'Four words share a link. The team on turn scores 2; if wrong, the next team can steal for 1.',
    'أربع كلمات بينها رابط مشترك. للاعب صاحب الدور نقطتان، وإن أخطأ تنتقل الفرصة للاعب التالي بنقطة.': 'Four words share a link. The player on turn scores 2; if wrong, the next player can steal for 1.',
    'يظهر بداية المثل، وأكملوه. التحكيم الآلي يتسامح مع الهمزات والتشكيل.': 'The start of a proverb appears — complete it. Judging forgives hamzas and diacritics.',
    'أسئلة في السيرة والقرآن والفقه الميسّر بإجابة مفتوحة.': 'Questions on the Seerah, Quran and basic fiqh, open answers.',
    'تنكشف التلميحات واحدًا تلو الآخر. كلما أجبتم مبكرًا زادت النقاط.': 'Clues are revealed one by one. The earlier you answer, the more points.',
    'تظهر أندية اللاعب بالترتيب الزمني. أي فريق يعرفه أولًا يأخذ نقاط التلميحات المتبقية.': "The player's clubs appear in order. The first team to get it takes the remaining clue points.",
    'تظهر أندية اللاعب بالترتيب الزمني. أي لاعب يعرفه أولًا يأخذ نقاط التلميحات المتبقية.': "The player's clubs appear in order. The first player to get it takes the remaining clue points.",
    'كل فريق يكتب تقديره سرًا. الأقرب يفوز بنقطة، والإصابة التامة بنقطة إضافية. تُعرض نسبة الخطأ بدقة.': 'Each team writes a secret estimate. Closest gets a point, an exact hit one more. The error percentage is shown.',
    'كل لاعب يكتب تقديره سرًا. الأقرب يفوز بنقطة، والإصابة التامة بنقطة إضافية. تُعرض نسبة الخطأ بدقة.': 'Each player writes a secret estimate. Closest gets a point, an exact hit one more. The error percentage is shown.',
    'نعرض رقمًا مرجعيًا، وعلى الفريق أن يقرر: هل الإجابة الحقيقية أعلى منه أم أقل؟': 'We show a reference number: is the real answer higher or lower?',
    'نعرض رقمًا مرجعيًا، وعلى اللاعب أن يقرر: هل الإجابة الحقيقية أعلى منه أم أقل؟': 'We show a reference number: is the real answer higher or lower?',
    'لكل سؤال ست إجابات شائعة مخفية. الفريق صاحب الدور يخمّن حتى ثلاثة أخطاء، ثم فرصة سرقة واحدة للفريق التالي.': 'Six popular answers are hidden. The team on turn guesses until three strikes, then the next team gets one steal.',
    'لكل سؤال ست إجابات شائعة مخفية. اللاعب صاحب الدور يخمّن حتى ثلاثة أخطاء، ثم فرصة سرقة واحدة للاعب التالي.': 'Six popular answers are hidden. The player on turn guesses until three strikes, then the next player gets one steal.',
    'مرّروا الجهاز؛ كل لاعب يرى سؤاله سرًا، لكن لاعبًا واحدًا يرى سؤالًا مختلفًا. أجيبوا بصوت عالٍ ثم اكشفوا الجاسوس.': 'Pass the device: everyone sees their question in secret, but one player gets a different one. Answer aloud, then expose the spy.',
    'كل فريق يمثل أكبر عدد من الكلمات في الوقت المحدد. كل كلمة صحيحة نقطة.': 'Each team acts out as many words as possible in time. Every correct word is a point.',
    'كل لاعب يمثل أكبر عدد من الكلمات في الوقت المحدد. كل كلمة صحيحة نقطة.': 'Each player acts out as many words as possible in time. Every correct word is a point.',
    'تصنيف واحد وقنبلة بمؤقت مخفي. قل كلمة ومرّر الجهاز. من تنفجر عنده يخسر، وتأخذ بقية الفرق نقطة.': 'One category, one bomb with a hidden timer. Say a word and pass the device. Whoever holds it when it blows loses; everyone else scores.',
    'تصنيف واحد وقنبلة بمؤقت مخفي. قل كلمة ومرّر الجهاز. من تنفجر عنده يخسر، وتأخذ بقية اللاعبين نقطة.': 'One category, one bomb with a hidden timer. Say a word and pass the device. Whoever holds it when it blows loses; everyone else scores.',
    'تظهر فئة، مثل «مدينة سعودية»، ويمر الجهاز على الجميع: كل فريق يكتب إجابة صحيحة سرًا. ثم تنكشف الإجابات معًا: الصحيحة التي لم يكتبها غيرك نقطة، والمكررة أو الخاطئة أو المتأخرة لا شيء. التحكيم يوحّد طرق الكتابة («أبها» و«ابها»).': 'A category appears (e.g. “a Saudi city”) and the device goes around: each team types a correct answer in secret. Then all answers are revealed: a correct answer nobody else wrote scores a point; duplicates, wrong or late answers score nothing. Spelling variants count as the same answer.',
    'تظهر فئة، مثل «مدينة سعودية»، ويمر الجهاز على الجميع: كل لاعب يكتب إجابة صحيحة سرًا. ثم تنكشف الإجابات معًا: الصحيحة التي لم يكتبها غيرك نقطة، والمكررة أو الخاطئة أو المتأخرة لا شيء. التحكيم يوحّد طرق الكتابة («أبها» و«ابها»).': 'A category appears (e.g. “a Saudi city”) and the device goes around: each player types a correct answer in secret. Then all answers are revealed: a correct answer nobody else wrote scores a point; duplicates, wrong or late answers score nothing. Spelling variants count as the same answer.',
    'كل جولة فئة، مثل «مدينة سعودية». كل مشارك يكتب إجابة صحيحة من جواله سرًا، ثم تنكشف الإجابات معًا. الإجابة الصحيحة التي لم يكتبها غيرك نقطة، والمكررة أو الخاطئة أو المتأخرة لا شيء. التحكيم آلي ويتسامح مع طرق الكتابة («أبها» و«ابها»). الإجابة غير الموجودة في القائمة تُقبل، ولشاشة العرض أو القائد رفضها قبل الاعتماد.': 'Each round has a category (e.g. “a Saudi city”). Everyone types a correct answer on their phone in secret, then all answers are revealed. A correct answer nobody else wrote scores a point; duplicates, wrong or late answers score nothing. Judging is automatic and forgives spelling variants. Answers not on the list are accepted, and the display or the leader can reject them before confirming.',
    'السؤال وخياراته في كل جوال. الكل يجيب معًا، والإجابة الصحيحة بنقاط حسب الصعوبة، وأسرع إجابة صحيحة +1. في الفرق: أول إجابة من الفريق تُعتمد.': "The question and options are on every phone. Everyone answers at once; correct answers score by difficulty and the fastest correct gets +1. In teams, the team's first answer counts.",
    'عبارة واحدة: صح أم خطأ؟ الإجابة الصحيحة نقطة، وأسرع إجابة صحيحة +1.': 'One statement: true or false? Correct scores 1, fastest correct +1.',
    'نعرض رقمًا مرجعيًا: هل الإجابة الحقيقية أعلى منه أم أقل؟ الإجابة الصحيحة نقطة، والأسرع +1.': 'A reference number: is the real answer higher or lower? Correct scores 1, fastest +1.',
    'أربع كلمات بينها رابط. الكل يكتب الإجابة من جواله: الصحيحة نقطتان، وأول صحيحة +1. التلميح يجعلها نقطة واحدة.': 'Four words share a link. Everyone types from their phone: correct scores 2, first correct +1. A hint drops it to 1.',
    'يظهر بداية المثل، والكل يكمله من جواله. التحكيم يتسامح مع الهمزات والتشكيل والتاء والهاء.': 'The start of a proverb appears and everyone completes it on their phone. Judging forgives spelling variants.',
    'أسئلة في السيرة والقرآن والفقه الميسّر. الكل يكتب الإجابة من جواله.': 'Questions on the Seerah, Quran and basic fiqh. Everyone types the answer on their phone.',
    'التلميحات تنكشف تلقائيًا. من يكتب الإجابة الصحيحة أولًا يأخذ نقاط التلميحات المتبقية. لكل لاعب محاولة واحدة مع كل تلميح.': 'Clues appear automatically. The first correct answer takes the remaining clue points. One try per clue.',
    'تظهر أندية اللاعب بالترتيب. من يعرفه أولًا يأخذ نقاط التلميحات المتبقية.': "The player's clubs appear in order. Whoever gets it first takes the remaining clue points.",
    'كل مشارك يكتب تقديره سرًا من جواله. الأقرب يأخذ نقطة، والإصابة التامة نقطة إضافية.': 'Everyone types a secret estimate on their phone. Closest scores 1, an exact hit 1 more.',
    'ست إجابات شائعة مخفية. المشارك صاحب الدور يكتب إجاباته من الجوال حتى ثلاثة أخطاء، ثم فرصة سرقة واحدة للتالي. كل إجابة مكشوفة نقطة.': 'Six popular answers are hidden. The player on turn types guesses until three strikes, then the next gets one steal. Each uncovered answer is a point.',
    'كل لاعب يرى سؤاله سرًا في جواله، لكن واحدًا يرى سؤالًا مختلفًا ولا يعرف ذلك. أجيبوا بصوت عالٍ وناقشوا، ثم صوّتوا من الجوال. من يكشف الجاسوس +1، وإن نجا الجاسوس +2.': 'Everyone sees their question on their phone, but one player gets a different one without knowing. Answer aloud, discuss, then vote from your phone. Catch the spy: +1. If the spy survives: +2.',
    'الكلمة تظهر في جوال الممثل فقط. يمثّلها بلا كلام، ويضغط ✔ عند كل كلمة صحيحة أو «تخطٍّ». كل كلمة صحيحة نقطة لفريقه (أو له في اللعب الفردي).': 'The word shows only on the actor’s phone. They act it out silently and tap ✔ for each correct guess or “Skip”. Each correct word is a point.',
    'تصنيف واحد، والقنبلة تنتقل بين الجوالات. من تكون عنده يقول كلمة من التصنيف ثم يضغط «مرّر». المؤقت مخفي! من تنفجر عنده يخسر، وتأخذ البقية نقطة.': 'One category; the bomb moves between phones. The holder says a word from the category, then taps “Pass”. The timer is hidden! Whoever holds it when it blows loses; everyone else scores.',
    'الجميع يلعب في الوقت نفسه من جواله، والزمن يُقاس داخل الجوال بدقة الملّي ثانية. الأقرب يأخذ نقطة، ومن يصيب بفارق 20 ملّي ثانية أو أقل نقطة إضافية. في الفرق يُحسب متوسط فارق أعضاء الفريق.': 'Everyone plays at once on their phone, timed on the phone to the millisecond. Closest scores 1, within 20 ms scores 1 more. In teams, the team average counts.',
    'كل لاعب يضغط زر جواله عند ظهور الضوء الأخضر. الزمن يُقاس داخل كل جوال من لحظة ظهور الأخضر عنده، فلا يظلم بطء الإنترنت أحدًا. الضغط قبل الأخضر يُقصي من الجولة.': 'Everyone taps their phone button when the light turns green. Time is measured on each phone from the moment it turns green, so slow internet is never unfair. Pressing early knocks you out of the round.',
    'صاحب أقل فارق يأخذ نقطة، ومن يصيب بفارق 20 ملّي ثانية أو أقل يأخذ نقطة إضافية.': 'Smallest difference scores 1; within 20 ms scores 1 more.',
    // إعدادات الألعاب
    'أسئلة لكل فريق': 'Questions per team', 'أسئلة لكل لاعب': 'Questions per player', 'أسئلة لكل مشارك': 'Questions per player', 'عدد الفرق': 'Teams', 'عدد اللاعبين': 'Players',
    'وقت النقاش': 'Discussion time', 'مدة الدور': 'Turn length', 'أقل مدة': 'Shortest fuse', 'أطول مدة': 'Longest fuse', 'أقل مدة يجب أن تكون أصغر من أطول مدة': 'The shortest fuse must be less than the longest',
    'تلميح جديد كل': 'New clue every', 'نادٍ جديد كل': 'New club every', 'نوع التحدي': 'Challenge type', 'رؤية المؤقت': 'Timer visibility', 'ظاهر': 'Visible', 'يختفي بعد 3 ث': 'Hides after 3 s',
    'مخفي': 'Hidden', 'أوقف عند الهدف': 'Stop on target', 'إحساس الوقت': 'Time sense', 'حجم اللوحة': 'Board size', '4×4 سريعة': '4×4 quick', 'مهلة الإجابة': 'Answer time', 'مهلة السؤال': 'Question time',
    'نوع الجولة': 'Round type', 'مع سؤال: الأسرع يجيب': 'With a question: fastest answers', 'سرعة فقط: الأسرع يأخذ النقطة': 'Speed only: fastest scores', 'اعرض سؤالًا عند الانطلاق': 'Show a question on go',
    'الهدف': 'Target', 'الهدف:': 'Target:', 'المدة': 'Duration', 'المدة الحقيقية:': 'Real duration:', 'نتيجة الجولة — الهدف': 'Round result — target',
    // اللعب
    'يجيب:': 'Answering:', 'يجيب الآن:': 'Answering now:', 'يختار الآن:': 'Picking now:', 'يختار الحرف:': 'Picking the letter:', 'يكتب:': 'Writing:', 'الدور على': 'Turn:',
    'صحيح (حكم يدوي)': 'Correct (manual)', 'تلميح (−نقطة)': 'Hint (−1 point)', 'اكتب إجابة اللاعب للتحقق الآلي…': "Type the player's answer to auto-check…", 'اكتب إجابة الفريق…': "Type the team's answer…",
    '✔ إجابة صحيحة': '✔ Correct answer', '✘ غير مطابقة': '✘ No match', '✘ ليست في القائمة': '✘ Not on the board', 'مكشوفة من قبل — جرّبوا غيرها': 'Already revealed — try another',
    'إجابة غير موجودة ✘': 'Not on the board ✘', 'كل إجابة مكشوفة = نقطة': 'Each revealed answer = 1 point', 'فرصة سرقة واحدة:': 'One steal chance:', 'خطأ — فرصة سرقة للفريق التالي': 'Wrong — steal chance for the next team',
    'خطأ — فرصة سرقة للاعب التالي': 'Wrong — steal chance for the next player', '(سرقة بنقطة واحدة)': '(steal for 1 point)', 'الإجابة الصحيحة:': 'Correct answer:', '✔ صحيح —': '✔ Correct —',
    'اختيار بالأرقام': 'Pick with keys', 'قيمة الإجابة الآن:': 'Answer worth now:', 'أي فريق يجيب أولًا': 'Any team, first to answer', 'أي لاعب يجيب أولًا': 'Any player, first to answer',
    'اكشف التلميح التالي': 'Reveal next clue', 'أجاب صحيحًا:': 'Answered correctly:', 'اختر الفريق الذي أجاب': 'Pick the team that answered', 'اختر اللاعب الذي أجاب': 'Pick the player that answered',
    'من اللاعب؟ محطات مسيرته بالترتيب': 'Who is the player? Career stops in order', 'هل الإجابة أعلى أم أقل من': 'Is the answer higher or lower than', 'أعلى': 'Higher', 'أقل': 'Lower', '▲ أعلى': '▲ Higher', '▼ أقل': '▼ Lower',
    'الأقرب يأخذ نقطة، والإصابة التامة نقطة إضافية.': 'Closest scores 1, an exact hit 1 more.', 'التقدير': 'Estimate', 'الفارق': 'Difference', 'نسبة الخطأ': 'Error %',
    'ما الرابط بين:': "What's the link between:", 'أكمل المثل': 'Complete the proverb', 'أول كلمة:': 'First word:', 'عدد كلمات الإجابة:': 'Words in the answer:', 'أحرف': 'letters',
    'مرّر الجهاز إلى': 'Pass the device to', 'اضغط مطوّلًا لرؤية سؤالك سرًا': 'Press and hold to see your question privately', 'رأيته — أخفِ ومرّر': 'Seen — hide and pass', 'اللاعب رقم': 'Player',
    'كل لاعب يقول إجابته بصوت عالٍ، ثم ناقشوا وصوّتوا': 'Everyone says their answer aloud — then discuss and vote', 'السؤال الأصلي:': 'Original question:', 'اكشف الجاسوس': 'Reveal the spy', '🕵️ الجاسوس:': '🕵️ The spy:',
    'سؤاله كان: «': 'Their question was: “', 'امنحوا النقاط يدويًا: للفريق الذي كشفه، أو لفريق الجاسوس إن نجا.': "Award points manually: to the team that caught them, or the spy's team if they escaped.",
    'امنحوا النقاط يدويًا: للاعب الذي كشفه، أو للاعب الجاسوس إن نجا.': 'Award points manually: to whoever caught them, or the spy if they escaped.',
    'ممثل واحد من الفريق.': 'One actor from the team.', 'الممثل:': 'Actor:', 'يرى الكلمة ويمثلها بلا كلام ولا حروف، وزملاؤه يخمّنون.': 'They see the word and act it out — no talking, no letters — while teammates guess.',
    'أنت الممثل: مثّل الكلمة بلا كلام، والبقية يخمّنون. كل كلمة يعرفونها نقطة لك.': "You're the actor: act it out silently while the others guess. Each word they get is a point for you.",
    'المدة': 'Time', 'صحيح:': 'Correct:', 'صحيحة،': 'correct,', 'الفريق التالي': 'Next team', 'اللاعب التالي': 'Next player', 'صحيحة ·': 'correct ·',
    'قل كلمة من التصنيف ثم مرّر الجهاز بسرعة. لا يُسمح بالتكرار. المؤقت مخفي!': 'Say a word from the category and pass the device fast. No repeats. The timer is hidden!',
    'أشعل الفتيل': 'Light the fuse', 'أشعل الفتيل 🔥': 'Light the fuse 🔥', 'تصنيف آخر': 'Another category', 'انفجرت! عند أي فريق؟': 'Boom! Which team had it?', 'انفجرت! عند أي لاعب؟': 'Boom! Who had it?',
    'إنهاء اللعبة والنتيجة': 'End game & results', 'مرّر عنه': 'Pass for them', 'القنبلة مع:': 'Bomb is with:', 'القنبلة مع': 'Bomb is with', '· تمريرات:': '· Passes:', '💥 انفجرت عند': '💥 It blew up on',
    'قل كلمة من التصنيف ثم اضغط «مرّر» في جوالك. ممنوع التكرار — والحكم للجميع!': 'Say a word from the category, then tap “Pass” on your phone. No repeats — everyone judges!', '💣 قلت كلمة — مرّر': '💣 Said it — pass',
    'أنا جاهز': "I'm ready", 'أرسل وأخفِ': 'Send & hide', 'اكتب إجابة صحيحة لا يكتبها غيرك!': "Write a correct answer nobody else will!", '(ليست في القائمة)': '(not on the list)',
    'اضغط على أي إجابة خاطئة لرفضها، ثم «اعتمد»': 'Tap any wrong answer to reject it, then “Confirm”', '✓ منفرد +1': '✓ Unique +1', '✗ مكررة': '✗ Duplicate', '✗ غير صحيحة': '✗ Wrong',
    'لم ينفرد أحد هذه الجولة': 'Nobody was unique this round', 'لم يكتب في الوقت:': "Didn't answer in time:", 'لم يكتب أحد إجابة في الوقت': 'Nobody answered in time', 'لم يكتب أحد إجابة': 'Nobody answered',
    'لا تخلي أحد يشوف الشاشة! عندك': "Don't let anyone see the screen! You have", 'ثانية بعد الضغط.': 'seconds after you tap.', '🎯 انفرد بإجابته:': '🎯 Unique answer:',
    '🏁 انتهت الجولة': '🏁 Round over', 'انتهت الجولة': 'Round over', '🤝 تعادل': '🤝 Tie', '🏆 انتهى الدوري': '🏆 League over',
    // الوقت والأزرار
    'اضغط للبدء': 'Tap to start', 'اضغط للإيقاف': 'Tap to stop', 'راقبوا المصباح جيدًا…': 'Watch the lamp closely…', 'كم ثانية أضاء المصباح؟': 'How many seconds was the lamp on?',
    'كم ثانية أضاء؟': 'How long was it on?', 'اكشف المدة': 'Reveal duration', 'تخمينك': 'Your guess', 'مثال 4.5': 'e.g. 4.5', 'عن الهدف ✓': 'from target ✓', 'تقديرك:': 'Your estimate:',
    'ابدأ جولة': 'Start round', 'ابدأ الجولة': 'Start round', 'إعادة الجولة': 'Replay round', 'انتظر الأخضر': 'Wait for green', 'اضغطوا الآن!': 'Press now!', 'اضغط!': 'Press!', 'اضغطوا الزر!': 'Hit the button!',
    'مبكر!': 'Too early!', 'مبكر! ✘': 'Too early! ✘', 'الجميع ضغط مبكرًا!': 'Everyone jumped early!', 'لم يضغط أحد': 'Nobody pressed', 'استعدوا…': 'Get ready…',
    'استعدوا… لا تضغطوا قبل الأخضر': "Get ready… don't press before green", 'استعدوا… الزر يفتح بعد لحظة': 'Get ready… the button opens shortly', 'استعد… الجولة تبدأ من شاشة العرض': 'Get ready… the display starts the round',
    'لا تضغط قبل أن يتحول الزر إلى الأخضر': "Don't press until the button turns green", 'اضغط «جولة جديدة» للبدء': 'Press “New round” to begin', 'بانتظار بدء الجولة': 'Waiting for the round to start',
    'اختصارات:': 'Shortcuts:', 'مسافة': 'Space', 'لبدء جولة.': 'to start a round.', 'أو استخدم': 'or use', '— يُقاس الزمن من لحظة الضغط الفعلية': '— timed from the actual press',
    // الحروف
    'ابدأ اللوحة': 'Start board', 'اختيار حرف': 'Pick a letter', 'سؤال حروف': 'Letter question', 'سؤال آخر': 'Another question', 'إلغاء ملكية هذه الخلية؟': 'Remove ownership of this cell?',
    'اضغط خلية مملوكة لإلغاء ملكيتها عند الخطأ في التحكيم.': 'Tap an owned cell to clear it if a ruling was wrong.', 'اختر فريقين مختلفين': 'Pick two different teams', 'اختر لاعبين مختلفين': 'Pick two different players',
    'الخلية لـ': 'Cell to', 'لم يُجب أحد — الخلية تبقى مفتوحة': 'No answer — the cell stays open', 'المباراة التالية': 'Next match', 'جدول الدوري': 'League table', 'نهاية الدوري': 'End of league',
    'مباراة بين طرفين.': 'A match between two sides.', 'تتفرج على هذه المباراة 👀': "You're watching this match 👀", ': يمين ↔ يسار': ': right ↔ left', ': أعلى ↕ أسفل': ': top ↕ bottom',
    '↔ يمين ويسار': '↔ right and left', '↕ أعلى وأسفل': '↕ top and bottom', 'حرف': 'Letter', 'حرف «': 'Letter “',
    // الإعدادات
    'المشاركون والإعدادات': 'Players & settings', 'طريقة اللعب': 'Play mode', 'فرق (لكل فريق لاعبون)': 'Teams (with members)', 'كل لاعب لحاله': 'Everyone for themselves',
    'لكل طريقة قائمتها ونقاطها المحفوظة.': 'Each mode keeps its own list and scores.', 'اسم الفريق': 'Team name', 'اسم اللاعب': 'Player name', 'حذف': 'Delete', '+ أضف لاعبًا ثم Enter': '+ Add a player, then Enter',
    'الاسم موجود في الفريق': 'That name is already in the team', '+ إضافة فريق': '+ Add team', '+ إضافة لاعب': '+ Add player', 'تصفير النقاط': 'Reset scores', 'إعادة ضبط الأسئلة المستخدمة': 'Reset used questions',
    'تصفير نقاط جميع الفرق؟': "Reset all teams' scores?", 'تصفير نقاط جميع اللاعبين؟': "Reset all players' scores?", 'ستظهر جميع الأسئلة من جديد': 'All questions will appear again', 'عن هذا الإصدار': 'About this version',
    'الأسئلة لا تتكرر حتى تنفد المجموعة. التحكيم الآلي يتجاهل التشكيل والهمزات، ويعدّ التاء المفتوحة والمربوطة والهاء في آخر الكلمة حرفًا واحدًا، ويتسامح مع خطأ إملائي بسيط.': 'Questions never repeat until a set runs out. Automatic judging ignores Arabic diacritics and hamza forms, and forgives small typos.',
    'إغلاق النوافذ — زر ↶ يتراجع عن آخر نقطة.': 'closes dialogs — ↶ undoes the last point.',
    // اللعب الجماعي
    'دخول غرفة': 'Join a room', 'اكتب رمز الغرفة الظاهر على شاشة العرض.': 'Enter the room code shown on the display.', 'رمز الغرفة': 'Room code', 'إنشاء غرفة': 'Create a room',
    'هذا الجهاز يصبح شاشة العرض ويدير اللعبة. يُفضّل جهاز كبير أو تلفاز، ويبقى مفتوحًا طوال اللعب.': 'This device becomes the display and runs the game. A big screen or TV is best; keep it open while playing.',
    'إنشاء غرفة جديدة': 'Create a new room', 'غرفة جديدة': 'New room', 'فرق': 'Teams', 'القائد': 'Leader', 'بدون قائد — تحكيم آلي': 'No leader — automatic judging', 'أنا القائد (هذا الجهاز)': "I'm the leader (this device)",
    'أعيّنه من اللاعبين': 'Pick one of the players', 'القائد يرى الإجابة الصحيحة، ويحكم بصح أو خطأ، ويعدّل نقاط الجميع في كل الألعاب.': "The leader sees the right answer, rules right or wrong, and can adjust everyone's points.",
    'ألعب أيضًا من هذا الجهاز': 'I also play from this device', 'اسمك': 'Your name', 'اكتب اسمك': 'Enter your name', 'إنشاء': 'Create', 'تعذّر إنشاء الغرفة، حاول مجددًا': "Couldn't create the room — try again",
    'الدخول إلى الغرفة': 'Joining room', 'رمز آخر': 'Different code', 'أنت داخل ✓': "You're in ✓", 'انتظر حتى تبدأ اللعبة على شاشة العرض.': 'Wait for the game to start on the display.',
    'ادخلوا من جوالاتكم على': 'Join from your phones at', 'ثم اكتبوا الرمز': 'then enter the code', 'نسخ رابط الدخول': 'Copy join link', 'تم نسخ الرابط': 'Link copied',
    'لا أحد بعد. اطلب من اللاعبين فتح الصفحة نفسها وكتابة الرمز.': 'Nobody yet. Ask players to open the same page and enter the code.', 'أنا القائد': "I'm the leader", 'اجعله القائد': 'Make leader',
    'اختر لعبة': 'Choose a game', 'إنهاء اللعبة': 'End game', 'إنهاء اللعبة والعودة للغرفة؟': 'End the game and return to the room?', 'إغلاق الغرفة على الجميع؟': 'Close the room for everyone?',
    'الخروج من الغرفة؟': 'Leave the room?', 'انتهت الغرفة': 'The room has ended', 'الرمز من 5 أرقام': 'The code has 5 digits', 'لا توجد غرفة بهذا الرمز': 'No room with that code',
    'الاسم مستخدم، اختر اسمًا آخر': 'Name taken — pick another', 'جارٍ الاتصال…': 'Connecting…', 'تعذّر الاتصال': "Couldn't connect", 'تأكد من اتصال الإنترنت ثم أعد تحميل الصفحة.': 'Check your internet connection and reload.',
    'انقطع الاتصال… يُعاد تلقائيًا': 'Connection lost… reconnecting', 'غرفة': 'Room', 'إخراج': 'Remove', 'أنت القائد': "You're the leader", 'تحكم بالنقاط والتحكيم من هنا': 'Control points and rulings here',
    'بانتظار بدء اللعبة من شاشة العرض': 'Waiting for the display to start the game', 'فريقك': 'Your team', 'نحتاج 3 لاعبين على الأقل': 'We need at least 3 players', 'نحتاج 3 لاعبين على الأقل (غير القائد)': 'We need at least 3 players (besides the leader)',
    'نحتاج طرفين على الأقل': 'We need at least two sides', 'لا يوجد لاعبون بعد': 'No players yet', 'نحتاج فريقين على الأقل': 'We need at least two teams', 'نحتاج لاعبَين على الأقل': 'We need at least two players',
    'بحكم القائد': 'Leader ruling', 'بحكم شاشة العرض': 'Display ruling', 'اقتراح التحكيم الآلي:': 'Auto-judge suggests:', 'صحيحة': 'correct', 'قريبة': 'close', 'غير مطابقة': 'no match',
    'يمكن الحكم على إجابة شفهية مباشرة.': 'You can rule on a spoken answer directly.', 'دوري: كل': 'League: every', 'يواجه الجميع —': 'plays everyone —', 'مباريات': 'matches', 'مباراة': 'match',
    'أسرع ضغطة تجاوب، وإن أخطأت تنتقل الفرصة للطرف الآخر.': 'Fastest buzz answers; if wrong, the other side gets the chance.', 'الزر مفتوح — أسرع ضغطة تجاوب': 'Buzzers open — fastest answers',
    'اقرأوا السؤال': 'Read the question', 'فرصة للطرف الآخر': 'Chance for the other side', 'فرصة سرقة: إجابة واحدة فقط!': 'Steal chance: one answer only!', 'دوركم!': 'Your turn!',
    'أنت الأسرع! اكتب الإجابة': "You're fastest! Type the answer", 'أو قلها للقائد': 'or tell the leader', ': أي لاعب منهم يكتب الإجابة': ': any of them types the answer', 'دورك! اكتب الإجابة': 'Your turn! Type the answer',
    'فرصتكم! أي واحد منكم يكتب الإجابة': 'Your chance! Any of you can type the answer', 'لم يُجب أحد إجابة صحيحة': 'Nobody answered correctly', 'منح هذه الإجابة للدور الحالي': 'Give this answer to the current turn',
    'إجابة شائعة…': 'Popular answer…', 'أخطاء متبقية': 'strikes left', 'أعطِ': 'Give', 'القائد أو شاشة العرض: اضغط خانة مخفية لمنحها للدور الحالي عند إجابة شفهية.': 'Leader or display: tap a hidden slot to award it to the current turn for a spoken answer.',
    'المشاركون': 'Players', 'السؤال: «': 'Question: “', '+ 1 للأسرع': '+ 1 for fastest', 'نقطة + 1 للأسرع': 'point + 1 for fastest', 'نقاط + 1 للأسرع': 'points + 1 for fastest',
    '⚡ أسرع إجابة صحيحة:': '⚡ Fastest correct answer:', '⚡ أول إجابة صحيحة:': '⚡ First correct answer:', 'للقائد فقط: الإجابة الصحيحة مظللة': 'Leader only: the correct answer is highlighted',
    'أول إجابة من فريقك تُعتمد': "Your team's first answer counts", 'اختر إجابتك': 'Choose your answer', 'اخترت:': 'You chose:', '— بانتظار الكشف': '— waiting for the reveal', '» — بانتظار الكشف': '” — waiting for the reveal',
    'أجاب زميلك': 'Your teammate answered', 'عن الفريق': 'for the team', 'أجاب': 'Answered', 'كتب': 'Wrote', 'اختار': 'Picked', 'كتب زميلك': 'Your teammate wrote', 'كتبت: «': 'You wrote: “', 'أرسلت: «': 'You sent: “',
    'إجابة واحدة فقط': 'One answer only', '، وتكفي إجابة صحيحة واحدة من الفريق': ', one correct answer from the team is enough', '، وأول إجابة من فريقك تُعتمد': ", your team's first answer counts",
    'تلميح (النقاط 1)': 'Hint (1 point)', 'أغلق الاستقبال': 'Close answers', 'إنهاء الاستقبال': 'Close answers', 'راجع الحكم الآلي واضغط على أي إجابة لعكسه، ثم «اعتمد»': 'Review the auto-judge, tap any answer to flip it, then “Confirm”',
    'القائد يراجع الإجابات…': 'The leader is reviewing answers…', 'بانتظار الإجابات…': 'Waiting for answers…', 'بانتظار اعتماد الإجابات…': 'Waiting for answers to be confirmed…', 'لم يُرسل أحد إجابة': 'Nobody sent an answer',
    'رقم فقط، مثل 1500': 'Numbers only, e.g. 1500', 'اكتب رقمًا': 'Enter a number', 'أول تقدير من فريقك يُعتمد — تشاوروا أولًا': "Your team's first estimate counts — discuss first", 'قدّر زميلك': 'Your teammate estimated',
    'من يعرفها أولًا يأخذ النقاط المتبقية': 'First to get it takes the remaining points', '✘ ليست هي — انتظر التلميح التالي لمحاولة جديدة': '✘ Not it — wait for the next clue to try again', 'من أنا؟': 'Who am I?',
    'من اللاعب؟ أنديته بالترتيب': 'Who is the player? Clubs in order', 'الدور:': 'Turn:', 'كل لاعب يقرأ سؤاله سرًا في جواله، ثم يجيب بصوت عالٍ': 'Everyone reads their question privately, then answers aloud',
    'لا تُره لأحد': "Don't show anyone", 'اضغط مطوّلًا لرؤية سؤالك': 'Press and hold to see your question', 'ابدأ النقاش ⏱': 'Start discussion ⏱', 'إلى التصويت': 'To the vote', 'إلى التصويت الآن': 'Vote now',
    'ناقشوا: من إجابته غريبة؟': 'Discuss: whose answer is odd?', 'صوّتوا من جوالاتكم: من الجاسوس؟': 'Vote from your phones: who is the spy?', 'من الجاسوس؟': 'Who is the spy?', 'صوّتَّ على': 'You voted for',
    'للقائد فقط — الجاسوس:': 'Leader only — the spy:', '· سؤاله:': '· their question:', 'سؤال الجاسوس: «': 'Spy question: “', 'أنت الممثل! الكلمة ستظهر هنا فقط': "You're the actor! The word shows only here",
    'ابدأ عن الممثل': 'Start for the actor', 'إنهاء الدور': 'End turn', 'الممثل الآن:': 'Acting now:', 'خمّنوا بصوت عالٍ! 🗣': 'Guess out loud! 🗣', 'خمّن بصوت عالٍ! 🗣 الممثل:': 'Guess out loud! 🗣 Actor:',
    'للقائد فقط — الكلمة:': 'Leader only — the word:', 'يبدأ الدور عندما يضغط الممثل «ابدأ» في جواله.': 'The turn starts when the actor taps “Start” on their phone.', 'اختر إجابتك': 'Choose your answer',
    'راقبوا المصباح… ': 'Watch the lamp… ', 'متوسط الفارق:': 'Average difference:', 'ثانية — كل لاعب يبدأ ويوقف من جواله': 'seconds — each player starts and stops on their phone', 'ثانية — دور': 'seconds — turn',
    'اختار زميلك': 'Your teammate picked', 'اختر واحدًا، ولا تتفق مع أحد!': "Pick one — and don't match anyone!", 'منفرد +1': 'unique +1', 'مكرر': 'duplicate',
    ': اكتب شيئًا لا يخطر على بال غيرك': ': write something nobody else would think of', 'لم ينفرد أحد هذه الجولة': 'Nobody was unique this round', 'لم يكتب في الوقت:': "Didn't answer in time:",
    'لم يختر في الوقت:': "Didn't pick in time:", '🎯 انفرد باختياره:': '🎯 Unique pick:',
    // إضافات
    '(أو:': '(or:', '(يلعب:': '(playing:', '+ إضافة': '+ Add', '» وطوله': '” — length', '» — احتُسبت صحيحة': '” — counted as correct', '»؟': '”?',
    'أسرع لاعب من كل فريق يمثّل فريقه.': 'The fastest player of each team represents it.', 'أعلى أم أقل من': 'higher or lower than', 'أول كلمة تبدأ بـ «': 'First word starts with “',
    'إلغاء القائد (تحكيم آلي)': 'Remove leader (auto-judging)', 'اختاروا حرفًا، وأجيبوا عن سؤال تبدأ إجابته بذلك الحرف. الخلية تصبح بلون الفريق الذي أجاب صحيحًا. أول فريق يصنع طريقًا متصلًا بين ضفتيه يفوز.': "Pick a letter and answer a question whose answer starts with it. The cell takes the colour of the team that answered. The first team to connect its two sides wins.",
    'اختر فريقك': 'Choose your team', 'استعد…': 'Get ready…', 'البقية': 'The rest', 'البقية يخمّنون بصوت عالٍ.': 'The rest guess out loud.', 'الزمن': 'Time', 'المدة الحقيقية': 'Real duration',
    'انتهى السؤال': 'Question over', 'انكشف! كل من صوّت عليه +1': 'Caught! Everyone who voted for them +1', 'بانتظار النتائج…': 'Waiting for results…', 'بنك المحتوى:': 'Content bank:',
    'تصنيفًا للقنبلة.': 'bomb categories.', 'راقبوا المصباح…': 'Watch the lamp…', 'زملاؤه يخمّنون بصوت عالٍ.': 'Teammates guess out loud.', 'سؤالًا وبطاقة بعد التنقيح، إضافة إلى': 'questions and cards, plus',
    'سيف العشر ثوانٍ': '10-second sword', 'ضغطت مبكرًا': 'You pressed early', 'ظاهر طوال الوقت': 'Always visible', 'عشوائي (5–15 ث)': 'Random (5–15 s)', 'عن الهدف': 'from target',
    'على شاشة لمس: كل فريق يلمس مربعه (يدعم اللمس المتعدد). على الحاسب: مفاتيح الفرق الموضحة.': 'On a touch screen each team taps its circle (multi-touch works). On a computer use the keys shown.',
    'فاز باللوحة': 'won the board', 'فاز بالمباراة': 'won the match', 'فرصة': 'Chance', 'فرق. اكتب أسماء لاعبي كل فريق ليتناوبوا على الإجابة، وسيظهر اسم صاحب الدور في كل سؤال. الأسماء اختيارية.': "teams. Add each team's members so they take turns; the current player is shown on each question. Names are optional.",
    'فريق الأعلى والأسفل': 'Top-bottom team', 'فريق الضفتين اليمنى واليسرى': 'Left-right team', 'كل الفرق تلعب في الجولة نفسها.': 'All teams play in the same round.',
    'كل فريق يضغط زره مرة واحدة — الضغط قبل الضوء الأخضر يُقصي الفريق من الجولة': 'Each team presses once — pressing before green knocks the team out of the round', 'كلمة تمثيل و': 'charades words and',
    'لا يوجد فريق آخر': 'No other team', 'لاعبين، كل لاعب له نقاطه ودوره.': 'players, each with their own points and turn.', 'لعب': 'Play', 'مبكر': 'Early', 'مخفي تمامًا': 'Fully hidden',
    'نجا الجاسوس! +2 له': 'The spy escaped! +2 to them', 'نصف دقيقة': 'Half a minute', 'يبدأ بحرف «': 'Starts with “', 'يختفي بعد 3 ثوانٍ': 'Hides after 3 s',
    'يضيء المصباح مدة عشوائية بين 1.5 و9 ثوانٍ، وكل فريق يكتب تقديره بالثواني. الأقرب يفوز.': 'The lamp lights for a random 1.5–9 seconds and each team writes its estimate in seconds. Closest wins.',
    '— اضغط حرفًا من اللوحة': '— tap a letter on the board', '— بانتظار حكم القائد': "— waiting for the leader's ruling", '— مكشوفة من قبل': '— already revealed', '— يجيب': '— answering', '— يكتب': '— writing',
    '≈ قريبة جدًا من «': '≈ very close to “', 'هو': 'him', 'هي': 'her',
    // أنواع تحدي الوقت والدخول من جهاز العرض
    'من أسرع': 'Fastest', '⚡ من أسرع': '⚡ Fastest', 'خمّن الوقت': 'Guess the time', '💡 خمّن الوقت': '💡 Guess the time', 'السيف': 'The Sword', '⚔️ السيف': '⚔️ The Sword',
    'السيف (10 ثوانٍ)': 'The Sword (10 s)', 'رؤية المؤقت في السيف': 'Timer visibility (Sword)', 'من أسرع، خمّن الوقت، والسيف': 'Fastest, Guess the time, The Sword',
    'كل فريق يضغط تشغيل ثم إيقاف بأسرع ما يمكن. الأقل زمنًا يفوز بنقطة.': 'Each team taps start then stop as fast as possible. Lowest time wins a point.',
    'أوقف المؤقت عند 10 ثوانٍ بالضبط. الأقرب يفوز بنقطة، ومن يصيب بفارق 20 ملّي ثانية أو أقل يأخذ نقطة إضافية.': 'Stop the timer at exactly 10 seconds. Closest wins a point; within 20 ms earns a bonus point.',
    'من يصيب بفارق 20 ملّي ثانية أو أقل يأخذ نقطة إضافية.': 'Within 20 ms earns a bonus point.',
    '⚡ شغّل وأوقف بأسرع ما يمكن': '⚡ Start and stop as fast as you can', '⚡ شغّل وأوقف بأسرع ما يمكن!': '⚡ Start and stop as fast as you can!', '⚔️ الهدف:': '⚔️ Target:', '⚔️ السيف — الهدف:': '⚔️ The Sword — target:',
    '⚡ من أسرع؟ الأقل زمنًا يفوز': '⚡ Fastest? Lowest time wins', '⚡ من أسرع؟ كل لاعب يضغط تشغيل ثم إيقاف بأسرع ما يمكن — الأقل زمنًا يفوز': '⚡ Fastest? Everyone taps start then stop as fast as possible — lowest time wins',
    'زمنك ✓ — بانتظار البقية': 'Your time ✓ — waiting for the others',
    'ثلاثة أنواع، والكل يلعب في الوقت نفسه من جواله بدقة الملّي ثانية: «من أسرع» تضغط تشغيل ثم إيقاف بأسرع ما يمكن، والأقل زمنًا يفوز. «خمّن الوقت» يضيء المصباح مدة، وتكتب كم ثانية أضاء. «السيف» توقف المؤقت عند 10 ثوانٍ بالضبط. الأقرب يأخذ نقطة، وفي «خمّن الوقت» و«السيف» من يصيب بفارق 20 ملّي ثانية أو أقل نقطة إضافية. في الفرق يُحسب متوسط أعضاء الفريق.': 'Three types, everyone plays at once on their phone to the millisecond: “Fastest” — tap start then stop as fast as possible, lowest time wins. “Guess the time” — the lamp lights up and you type how long. “The Sword” — stop the timer at exactly 10 seconds. Closest scores 1; in Guess and Sword, within 20 ms scores 1 more. In teams, the team average counts.',
    '🎮 ألعب من هذا الجهاز': '🎮 Play on this device', 'ألعب من هذا الجهاز': 'Play on this device',
    'ما دخل أي لاعب بعد: افتحوا الرابط من الجوالات واكتبوا الرمز، أو اضغط «ألعب من هذا الجهاز»': 'No players yet: open the link on phones and enter the code, or tap “Play on this device”',
    'نحتاج لاعبين في فريقين مختلفين على الأقل': 'We need players in at least two different teams', 'اكتب اسمك': 'Enter your name', 'اختر فريقك': 'Choose your team',
    // التجربة الحرة
    'تجربة تحدي الوقت': 'Time Challenge practice', '🎯 تجربة تحدي الوقت': '🎯 Time Challenge practice', '🎯 تجربة حرة': '🎯 Free practice', 'ابدأ التجربة': 'Start practice',
    'العب لحالك بدون غرفة ولا قائد: من أسرع، خمّن الوقت، والسيف — محاولات بلا نهاية.': 'Play solo — no room, no leader: Fastest, Guess the time and The Sword, unlimited tries.',
    'تجربة حرة: العب لحالك بدون غرفة ولا قائد، وجرّب قد ما تبي.': 'Free practice: play solo with no room or leader, as many times as you like.',
    '⚔️ الهدف:': '⚔️ Target:', '💡 راقب المصباح ثم اكتب كم ثانية أضاء': '💡 Watch the lamp, then type how many seconds it was on',
    '🏆 أفضل نتيجة:': '🏆 Best:', 'اضغط لمحاولة جديدة': 'Tap to try again', '🏆 رقم قياسي جديد!': '🏆 New record!', 'متوسط آخر': 'Average of last', 'محاولات:': 'tries:',
    'محاولة جديدة': 'Try again', 'المدة الحقيقية:': 'Real duration:', 'تقديرك': 'your guess',
    '🎯 تجربة': '🎯 Practice', 'تجربة حرة: العب لحالك بدون غرفة ولا قائد ولا نقاط، وجرّب الأنواع الثلاثة قد ما تبي.': 'Free practice: play solo — no room, no leader, no points — and try all three modes as much as you like.',
    'ما بدأت اللعبة': "The game didn't start", 'تمام': 'OK',
    'أُغلقت الغرفة لأن شاشة القائد غابت': "The room closed because the leader's screen was away", 'أغلق القائد اللعبة': 'The leader closed the game',
    'خرج القائد — تنتهي اللعبة للجميع إن لم يرجع': "The leader left — the game ends for everyone unless they're back", 'خرج القائد فانتهت اللعبة': 'The leader left, so the game ended',
    'إنهاء اللعبة للجميع والخروج؟': 'End the game for everyone and leave?',
    'ما دخل أي لاعب بعد. افتحوا الرابط من الجوالات واكتبوا الرمز، أو اضغط «🎮 ألعب من هذا الجهاز» في قائمة الحاضرين.': 'No players have joined yet. Open the link on phones and enter the code, or tap “🎮 Play on this device” in the players list.',
    'لعبة الحروف مباراة بين فريقين: نحتاج لاعبًا واحدًا على الأقل في كل فريق.': 'Letter Hive is a match between two teams: we need at least one player in each team.',
    'لعبة الحروف مباراة: نحتاج لاعبَين على الأقل.': 'Letter Hive is a match: we need at least two players.',
    'هذه اللعبة تحتاج لاعبَين على الأقل، والداخل الآن لاعب واحد.': 'This game needs at least two players; only one has joined.',
    // التبديل
    'العربية': 'العربية', 'English': 'English',
  };
  // كلمات وعبارات قصيرة تُستخدم داخل نصوص مركّبة (لا تُطبق إلا إذا غطّت النص كله)
  const PARTS = {
    'من': 'of', 'إلى': 'to', 'و': 'and', 'في': 'in', 'لـ': 'to', '·': '·', 'نقطة': 'point', 'نقاط': 'points', 'لعبة': 'games', 'الجولة': 'Round', 'السؤال': 'Question',
    'خيارات': 'options', 'الأخيرة: اختر من ثلاثة': 'Final: pick from three', 'فريق': 'Team', 'لاعب': 'Player', 'غرفة': 'Room', 'الحاضرون': 'Present', 'متصل': 'online', 'غير متصل': 'offline',
  };
  const RULES = [
    [/^الحاضرون \((\d+)\)$/, 'Present ($1)'], [/^⚙ الفرق \((\d+)\)$/, '⚙ Teams ($1)'], [/^⚙ اللاعبون \((\d+)\)$/, '⚙ Players ($1)'],
    [/^(\d+) لعبة$/, '$1 games'], [/^(\d+) ث$/, '$1 s'], [/^(\d+) د$/, '$1 min'], [/^(\d+) من (\d+)$/, '$1 of $2'],
    [/^لا تخلي أحد يشوف الشاشة! عندك (\d+) ثانية بعد الضغط\.$/, "Don't let anyone see the screen! You have $1 seconds after you tap."],
    [/^من (\d+) إلى (\d+) فرق\. اكتب أسماء لاعبي كل فريق ليتناوبوا على الإجابة، وسيظهر اسم صاحب الدور في كل سؤال\. الأسماء اختيارية\. لكل طريقة قائمتها ونقاطها المحفوظة\.$/, '$1 to $2 teams. Add member names so they take turns answering; the current player is shown on each question. Names are optional. Each mode keeps its own list and scores.'],
    [/^من (\d+) إلى (\d+) لاعبين، كل لاعب له نقاطه ودوره\. لكل طريقة قائمتها ونقاطها المحفوظة\.$/, '$1 to $2 players, each with their own points and turns. Each mode keeps its own list and scores.'],
    [/^بنك المحتوى: $/, 'Content bank: '], [/^سؤالًا وبطاقة بعد التنقيح، إضافة إلى (\d+) كلمة تمثيل و(\d+) تصنيفًا للقنبلة\.$/, 'questions and cards after cleanup, plus $1 charades words and $2 bomb categories.'],
    [/^خرج القائد — تُغلق اللعبة خلال (\d+) ث إن لم يرجع$/, "The leader left — the game closes in $1 s unless they're back"],
    [/^حذف «(.*)»؟$/, 'Delete “$1”?'], [/^(\d+) لاعبين$/, '$1 players'], [/^(\d+) فرق$/, '$1 teams'],
  ];
  const AR = /[؀-ۿ]/;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const all = { ...PARTS, ...D };
  const keys = Object.keys(all).filter(k => k.trim().length > 1 || k === 'و').sort((a, b) => b.length - a.length);
  // المفتاح يطابق كلمات كاملة فقط، حتى لا تتركّب ترجمة من أجزاء كلمة
  const big = new RegExp('(?<![\\u0600-\\u06FF])(?:' + keys.map(esc).join('|') + ')(?![\\u0600-\\u06FF])', 'g');
  /* صيغة «لاعب» التي تولّدها U() تُعاد إلى صيغة «فريق» للبحث، ثم تُقال الترجمة بصيغة اللاعب */
  const unU = s => s.replace(/اللاعبين الآخرين/g, 'الفرق الأخرى').replace(/بقية اللاعبين/g, 'بقية الفرق').replace(/كل اللاعبين/g, 'كل الفرق').replace(/جميع اللاعبين/g, 'جميع الفرق')
    .replace(/لاعبَين/g, 'فريقين').replace(/اللاعبين/g, 'الفرق').replace(/اللاعب/g, 'الفريق').replace(/لاعب/g, 'فريق');
  const toPlayer = s => s.replace(/\b(T|t)eams\b/g, (m, c) => c === 'T' ? 'Players' : 'players').replace(/\b(T|t)eam\b/g, (m, c) => c === 'T' ? 'Player' : 'player').replace(/\b(T|t)eammates\b/g, 'Other players');
  function tr(s) {
    const r = tr0(s); if (r != null) return r;
    const t = s.trim(); if (!/لاعب/.test(t)) return null;
    const r2 = tr0(unU(s)); return r2 == null ? null : toPlayer(r2);
  }
  function tr0(s) {
    const t = s.trim(); if (!t || !AR.test(t)) return null;
    let out = D[t];
    if (out == null) for (const [re, rep] of RULES) if (re.test(t)) { out = t.replace(re, rep); break; }
    if (out == null) { const r = t.replace(big, m => all[m]); if (!AR.test(r)) out = r.replace(/\s+/g, ' '); }
    if (out == null || AR.test(out)) return null;
    return s.replace(t, out);
  }
  window.tr = tr;
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  const doNode = n => {
    if (n.nodeType === 3) { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || (p.closest && p.closest('[data-noi18n], .hex, svg'))) return; const r = tr(n.nodeValue); if (r != null && r !== n.nodeValue) n.nodeValue = r; return; }
    if (n.nodeType !== 1) return;
    if (n.closest('[data-noi18n]')) return;
    for (const a of ATTRS) if (n.hasAttribute(a)) { const r = tr(n.getAttribute(a)); if (r != null) n.setAttribute(a, r); }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let c; while ((c = w.nextNode())) {
      if (c.nodeType === 1) { for (const a of ATTRS) if (c.hasAttribute(a)) { const r = tr(c.getAttribute(a)); if (r != null) c.setAttribute(a, r); } }
      else doNode(c);
    }
  };
  const mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') doNode(m.target); else if (m.type === 'attributes') doNode(m.target); else m.addedNodes.forEach(doNode); } });
  const start = () => { doNode(document.body); const tt = tr(document.title); if (tt) document.title = tt; mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  /* للفحص أثناء التطوير: النصوص العربية التي بقيت دون ترجمة في الواجهة */
  window.__i18nMissing = () => { const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let c; while ((c = w.nextNode())) { const t = c.nodeValue.trim(); if (t && AR.test(t) && !(c.parentNode.closest && c.parentNode.closest('.hex, svg, [data-noi18n], input'))) out.add(t); } return [...out]; };
})();
