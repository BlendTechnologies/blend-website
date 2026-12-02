// Film 03 on /how-it-works: the design. The story is the founder's of 2026-10-22, on the editor as it runs today,
// for Blend Demo: the quiz starts in the look the product gives a new brand and ends in the live demo quiz's own.
const SCROLL = '.fz [data-fz="panel"] > .fz-s,.fz [data-fz="list"] > .fz-s';
export default {
  demo: 'design', recipe: 'design', frames: ['q0', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 's1', 's2', 'q1'], rest: 14,
  note: `03, Design: the quiz editor, drawn from the product as it runs today, for Blend Demo (founder, 2026-10-22:
the whole dashboard first and last; 2026-12-02: the demo, in the look its quiz has now). The quiz starts in the look
a new brand gets and becomes the live demo quiz's, panel by panel. Every editor frame is the editor after a real
edit to its unsaved draft, and the finished draft is the demo's theme value for value:
  0  the whole dashboard, on the Quiz page, its preview in the new brand look
  1  in to Edit quiz: Open editor
  2  the editor, on Brand essentials, in the default look ("Start from" reads Basic, and reads nothing once a
     colour has been changed)
  3  the logo link pasted, Background set to Lit and the twelve colours in: the quiz turns dark, with light on it
  4  down to the colours: three hex values type themselves
  5  Typography: the heading a size up, its bold off
  6  Layout and spacing: the twelve layouts, Classic kept
  7  Answers and buttons, on the goals question: Card answers
  8  down to Buttons: Both
  9  Transitions: Lift
  10 the Content tab: the goals question, lit in the colour the demo gives its Goals section; its text, then
     its answer labels
  11 Quiz setup: the goals offered, 40 of 40
  12 the question groups: the intro slides switched off; Save
  13 Save draft
  14 back on the Quiz page, the live preview in the brand's design
  15 back out to the whole dashboard
The Quiz page's live preview cannot load here, so the editor's own first screen is planted in it, under the
test-run strip. Reduced motion holds beat 14.`,
  css: S => `
${S} ${SCROLL}{transition:transform .9s cubic-bezier(.65,0,.25,1)}`,
  beats: [
    { ms: 1600, frame: 'q0', shot: 'full' },
    { ms: 2000, frame: 'q0', shot: { on: [500, 380, 1072, 300], s: 1.8 }, press: [['q0:open', .95]] },
    { ms: 2400, frame: 'e1', swapAt: .2, shot: { on: [304, 140, 1696, 985], s: 1.17 } },
    { ms: 2600, frame: 'e2', swapAt: .1, shot: 'same', flip: [['e2:wash', .35]] },
    { ms: 3400, frame: 'e2', shot: 'same', type: [['e2:cbg', 7, 1.1, .6], ['e2:chead', 7, 1.7, .6], ['e2:cbtn', 7, 2.3, .6]], css: '& .fz-fe2 [data-fz="panel"] > .fz-s{transform:translateY(-700px)}' },
    { ms: 2800, frame: 'e3', swapAt: .1, shot: 'same', type: [['e3:hsize', 2, 1.0, .4]], press: [['e3:hbold', 1.8]] },
    { ms: 2000, frame: 'e4', swapAt: .1, shot: 'same' },
    { ms: 2800, frame: 'e5', swapAt: .1, shot: 'same', press: [['e5:tilea', 1.2]] },
    { ms: 2800, frame: 'e5', shot: 'same', press: [['e5:tileb', 1.5]], css: '& .fz-fe5 [data-fz="panel"] > .fz-s{transform:translateY(-520px)}' },
    { ms: 2400, frame: 'e6', swapAt: .1, shot: 'same', press: [['e6:tile', 1.1]] },
    { ms: 3600, frame: 'e7', swapAt: .1, shot: { on: [72, 64, 1928, 1061], s: 1.04 }, css: '& .fz-fe7 [data-fz="panel"] > .fz-s{transform:translateY(-440px);transition-delay:1.6s}' },
    { ms: 3400, frame: 's1', swapAt: .1, shot: { on: [488, 167, 1024, 792], s: 1.4 }, css: '& .fz-fs1 [data-fz="list"] > .fz-s{transform:translateY(-310px);transition-delay:1.5s}' },
    { ms: 3200, frame: 's2', swapAt: .1, shot: 'same', press: [['s2:tog', .8], ['s2:msave', 2.3]] },
    { ms: 2200, frame: 'e7', swapAt: .15, shot: { on: [1640, 64, 360, 160], s: 2.6 }, press: [['e7:save', 1.0]], css: '& .fz-fe7 [data-fz="panel"] > .fz-s{transform:none;transition-delay:0s}' },
    { ms: 2800, frame: 'q1', swapAt: .15, shot: { on: 'preview', s: 1.3 } },
    { ms: 2400, frame: 'q1', shot: 'full' },
  ],
};
