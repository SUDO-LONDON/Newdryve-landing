/**
 * Learner guides and the Norwich test-centre pages, checked against GOV.UK and
 * DVSA on 13 December 2026. They use the shared template in
 * pages/[...slug].astro and are added to seoPages in seo-pages.ts.
 *
 * The test-centre pages and three older guides (how many lessons, booking,
 * waiting times) moved here from seo-pages.ts when they were rewritten for the
 * 2026 booking rules and the closure of Jupiter Road.
 *
 * Same rule as config/site.ts: nothing goes in here that cannot be verified.
 * Every figure names its source (a quick fact carries it in `source`), and
 * each page lists the pages it relied on. When DVSA publishes new figures
 * (pass rates every June, waiting times every month), update them here and
 * change lastReviewed.
 */

import type { SeoPage } from './seo-pages';
import { GUIDE_SOURCES as g } from './guide-sources';

const REVIEWED = '13 December 2026';

/* ------------------------------------------------------------------------ */
/* Norwich test centres                                                     */
/* ------------------------------------------------------------------------ */

const peachmanWay: SeoPage = {
  slug: 'test-centres/norwich-peachman-way',
  title: 'Norwich Peachman Way Driving Test Centre: Pass Rate and Waits | Newdryve',
  description:
    'Norwich Peachman Way driving test centre: the address, its DVSA pass rate (61.7% in 2025–26), waiting times, which centres you can move your test to, and how to prepare.',
  h1: 'Norwich Peachman Way driving test centre',
  kicker: 'Test centre guide',
  summary:
    'Peachman Way, on Broadland Business Park, is the Norwich driving test centre. DVSA’s figures put its car pass rate at 61.7% from April 2025 to March 2026, against 50.0% across Great Britain.',
  lastReviewed: REVIEWED,
  updatedNote:
    'Always check your DVSA booking confirmation for the final address, date, time and arrival instructions.',
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Car tests', value: 'Yes. Peachman Way is where Norwich car tests are taken' },
    {
      label: 'Address',
      value: 'Plot 16A, Peachman Way, Broadland Business Park, Thorpe St Andrew, Norwich NR7 0WE',
      source: g.govTestCentres,
    },
    {
      label: 'Pass rate',
      value: '61.7% of car tests, April 2025 to March 2026 (Great Britain: 50.0%)',
      source: g.dvsaCarData,
    },
    {
      label: 'Typical wait',
      value: '10.7 weeks from booking to test (median, November 2026)',
      source: g.dvsaCarData,
    },
    {
      label: 'You can move your test to',
      value: 'Lowestoft, Bury St Edmunds or King’s Lynn',
      source: g.govTestCentreMoves,
    },
    {
      label: 'Other tests here',
      value: 'Motorcycle modules 1 and 2, instructor tests, and lorry and bus tests since November 2026',
    },
    {
      label: 'Nearby areas',
      value:
        'Thorpe St Andrew, Sprowston, Heartsease, Dussindale, Rackheath, Postwick, Brundall, Blofield, Acle and Wroxham',
    },
  ],
  sections: [
    {
      heading: 'Pass rate at Peachman Way',
      body: [
        'DVSA publishes the number of tests and passes at every centre. From April 2025 to March 2026, Peachman Way took 12,541 car tests and 7,740 were passes: a pass rate of 61.7%. Across Great Britain it was 50.0%. The year before, Peachman Way’s rate was 57.0%.',
        'A centre’s pass rate reflects who tests there and how ready they were, as well as the roads. It is not your own chance of passing, so book when you are ready rather than because a centre looks easier.',
      ],
      items: [
        {
          title: 'First attempts',
          body: '63.1% of learners taking their first test here passed (4,584 of 7,263). Across Great Britain: 50.5%.',
        },
        {
          title: 'Automatic tests',
          body: '55.4% of automatic tests here were passes (1,504 of 2,716). Across Great Britain: 44.6%.',
        },
        {
          title: 'Nearby centres compared',
          body: 'Ipswich 62.3%, King’s Lynn 51.9%, Bury St Edmunds 46.2% and Lowestoft 43.3% over the same year.',
          href: '/guides/norwich-driving-test-pass-rate',
        },
      ],
    },
    {
      heading: 'Waiting times and moving your test',
      body: [
        'In November 2026 the median wait at Peachman Way, from booking to taking the test, was 10.7 weeks, against 10.0 weeks across Great Britain. 41% of tests were taken within 7 weeks of booking, and 27.5% more than 21 weeks after. Nearby, the median was 5.4 weeks at Ipswich, 6.4 at King’s Lynn, 11.4 at Bury St Edmunds and 16.3 at Lowestoft.',
        'Since 9 June 2026 you can only move a booked test to one of the 3 centres nearest to where it is booked, or back to the centre you first booked. For Peachman Way those are Lowestoft, Bury St Edmunds and King’s Lynn. Ipswich is not one of them: if you want to test there, book it there from the start.',
      ],
      items: [
        {
          title: 'Waiting times explained',
          body: 'What the figures mean, and how to look for an earlier date under the 2026 rules.',
          href: '/guides/driving-test-waiting-times',
        },
        {
          title: 'Booking rules',
          body: 'Only you can book your test, and you can change it twice.',
          href: '/guides/how-to-book-driving-test',
        },
      ],
    },
    {
      heading: 'Where it is and who it may suit',
      body: [
        'The centre is on Broadland Business Park, on the eastern edge of Norwich. Since the Jupiter Road centre in Hellesdon closed on 31 October 2026, it is the only driving test centre in Norwich, so learners from every side of the city test here.',
        'For learners around Thorpe St Andrew, Sprowston, Heartsease, Dussindale, Rackheath, Postwick, Brundall, Blofield, Acle and Wroxham it is close to home. From the north and west of the city, plan the journey so you arrive calm.',
      ],
      items: [
        {
          title: 'East Norwich and Broadland',
          body: 'Thorpe St Andrew, Sprowston, Heartsease, Dussindale, Rackheath, Brundall and Blofield are the nearest areas.',
        },
        {
          title: 'North and west Norwich',
          body: 'Hellesdon, Drayton, Taverham and Costessey learners used to be nearer Jupiter Road, which has closed.',
          href: '/test-centres/norwich-jupiter-road',
        },
        {
          title: 'Further out',
          body: 'From south or mid Norfolk, compare travel time to Peachman Way with the regional centres before you book.',
          href: '/test-centres',
        },
      ],
    },
    {
      heading: 'Getting ready for Peachman Way',
      body: [
        'Expect preparation to include business-park roads, varying speed limits, multi-lane roundabouts, residential streets, busy commuter times and independent driving. Your instructor should build these skills across lessons rather than drill one route.',
        'A good plan for test day includes arriving in good time, a car that meets the test rules, your licence, and enough recent practice that the first few minutes of the test do not feel unfamiliar.',
      ],
      items: [
        {
          title: 'No official routes',
          body: 'DVSA has not published test routes since 2010. Practise the kinds of roads around the east of the city instead.',
          href: '/guides/peachman-way-test-routes',
        },
        {
          title: 'Test day checklist',
          body: 'What to bring, and the rules your car must meet.',
          href: '/guides/driving-test-day-checklist',
        },
        {
          title: 'Instructor fit',
          body: 'Ask your instructor how often they prepare learners for Peachman Way, and whether your pick-up point works for that plan.',
        },
      ],
    },
    {
      heading: 'How to book Peachman Way',
      body: [
        'Book on GOV.UK yourself. Since 12 May 2026 only the learner can book or manage their own test, and it is against the law for anyone else to book it for you, your instructor included. You need your driving licence number, your theory test pass and a card.',
        'Agree the date with your instructor first, so they and their car are free. If Peachman Way has no suitable dates, remember that a Norwich booking can only be moved to Lowestoft, Bury St Edmunds or King’s Lynn.',
      ],
    },
  ],
  faqs: [
    {
      q: 'What is the pass rate at Norwich Peachman Way?',
      a: '61.7% of car tests from April 2025 to March 2026, from 12,541 tests, according to DVSA. The Great Britain average was 50.0%.',
    },
    {
      q: 'Is Peachman Way the only test centre in Norwich?',
      a: 'Yes. Jupiter Road in Hellesdon closed on 31 October 2026, and its lorry and bus tests moved to Peachman Way.',
    },
    {
      q: 'How long is the wait for a test at Peachman Way?',
      a: 'The median wait in November 2026 was 10.7 weeks from booking to test. Live availability is only on the GOV.UK booking service.',
    },
    {
      q: 'Can I move my Norwich test to another centre?',
      a: 'Only to Lowestoft, Bury St Edmunds or King’s Lynn, the 3 centres nearest Peachman Way, or back to the centre you first booked. You can change a booking twice.',
    },
    {
      q: 'Does Newdryve show instructors who cover Peachman Way?',
      a: 'Yes. Instructor profiles show the test centres they use, as well as their pick-up area and availability.',
    },
  ],
  related: [
    'guides/norwich-driving-test-pass-rate',
    'guides/peachman-way-test-routes',
    'guides/driving-test-waiting-times',
    'guides/how-to-book-driving-test',
    'driving-lessons/norwich',
    'test-centres',
  ],
  sources: [g.govTestCentres, g.dvsaCarData, g.govTestCentreMoves, g.govBookingRules2026, g.govBookTest],
};

const jupiterRoad: SeoPage = {
  slug: 'test-centres/norwich-jupiter-road',
  title: 'Norwich Jupiter Road Test Centre Has Closed | Newdryve Guide',
  description:
    'The Jupiter Road driving test centre in Hellesdon, Norwich closed on 31 October 2026. Lorry and bus tests moved to Peachman Way, where Norwich car tests are taken.',
  h1: 'Norwich Jupiter Road test centre has closed',
  kicker: 'Test centre guide',
  summary:
    'DVSA closed its Jupiter Road site in Hellesdon on 31 October 2026. Its lorry and bus tests moved to Peachman Way on Broadland Business Park from 2 November 2026, so every Norwich driving test is now taken at Peachman Way.',
  lastReviewed: REVIEWED,
  updatedNote:
    'Always check your DVSA booking confirmation for the final address, date, time and arrival instructions.',
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Status', value: 'Closed on 31 October 2026', source: g.govTestCentres },
    { label: 'Old address', value: 'Jupiter Road, Hellesdon, Norwich NR6 6SU' },
    {
      label: 'Lorry and bus tests now',
      value: 'Start-Rite, Broadland Business Park, Peachman Way, Norwich NR7 0WF, since 2 November 2026',
      source: g.govTestCentres,
    },
    { label: 'Car tests', value: 'Peachman Way, Broadland Business Park, Norwich NR7 0WE' },
  ],
  sections: [
    {
      heading: 'What changed',
      body: [
        'GOV.UK’s test centre finder says the Jupiter Road site in Hellesdon closed on 31 October 2026. Lorry and bus tests have been taken at a new site on Peachman Way, on Broadland Business Park, since 2 November 2026.',
        'Jupiter Road used to take some car tests too: DVSA’s figures show 3,032 car tests there from April 2024 to March 2025, and none the following year. Norwich car tests are taken at Peachman Way.',
      ],
      items: [
        {
          title: 'Car tests',
          body: 'Taken at Peachman Way, on Broadland Business Park on the eastern edge of Norwich.',
          href: '/test-centres/norwich-peachman-way',
        },
        {
          title: 'Lorry and bus tests',
          body: 'Moved to Start-Rite, Broadland Business Park, Peachman Way, NR7 0WF. Your booking confirmation gives the exact address.',
        },
        {
          title: 'Other centres',
          body: 'A Norwich test can be moved to Lowestoft, Bury St Edmunds or King’s Lynn, the 3 centres nearest to it.',
          href: '/test-centres',
        },
      ],
    },
    {
      heading: 'If you live in north or west Norwich',
      body: [
        'Learners in Hellesdon, Old Catton, Mile Cross, Drayton, Taverham, Horsford, Spixworth and Costessey now take their test at Peachman Way, on the other side of the city. Plan the journey, and leave time to arrive calm.',
        'Practise the kinds of roads you will meet around the east of the city, such as multi-lane roundabouts and faster roads, as well as quiet residential streets.',
      ],
      items: [
        {
          title: 'Roads to practise',
          body: 'Why there is no official route list, and what to practise instead.',
          href: '/guides/peachman-way-test-routes',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'Is Jupiter Road still a driving test centre?',
      a: 'No. It closed on 31 October 2026. Lorry and bus tests moved to Peachman Way from 2 November 2026, and Norwich car tests are taken there too.',
    },
    {
      q: 'Where do I take my car test in Norwich now?',
      a: 'At Peachman Way, Broadland Business Park, Norwich NR7 0WE. It is the only driving test centre in Norwich.',
    },
    {
      q: 'Where are lorry and bus tests taken in Norwich?',
      a: 'At the new site on Peachman Way: Start-Rite, Broadland Business Park, Norwich NR7 0WF. Check the address on your booking confirmation.',
    },
    {
      q: 'Should I practise old Jupiter Road test routes?',
      a: 'No. DVSA has not published test routes since 2010, and the centre has closed. Practise a wide range of roads instead.',
    },
  ],
  related: [
    'test-centres/norwich-peachman-way',
    'test-centres',
    'guides/norwich-driving-test-pass-rate',
    'guides/how-to-book-driving-test',
    'driving-lessons/norwich',
  ],
  sources: [g.govTestCentres, g.dvsaCarData, g.govTestCentreMoves, g.dsaRoutes2010],
};

/* ------------------------------------------------------------------------ */
/* Rewritten guides                                                         */
/* ------------------------------------------------------------------------ */

const howManyLessons: SeoPage = {
  slug: 'guides/how-many-lessons-to-pass',
  title: 'How Many Driving Lessons Do You Need to Pass? | Newdryve',
  description:
    'How many driving lessons learners need: the averages the Department for Transport cites, what changes the number, and how to tell when you are ready.',
  h1: 'How many driving lessons do you need to pass?',
  kicker: 'Progress guide',
  summary:
    'There is no set number. Studies cited by the Department for Transport found learners averaged 37 to 52 hours with an instructor, plus 13 to 20 hours of private practice. Your own path depends on how you progress.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'With an instructor', value: '37 to 52 hours on average, in studies the DfT cites', source: g.govMinLearning },
    { label: 'Private practice', value: '13 to 20 hours on average, on top', source: g.govMinLearning },
    {
      label: 'Lessons and practice together',
      value: '1.5 times more likely to pass than lessons alone',
      source: g.readyToPassToolkit,
    },
    { label: 'Minimum', value: 'None: GOV.UK sets no minimum number of lessons', source: g.govLearning },
    { label: 'Newdryve role', value: 'Track lessons, skills, and readiness' },
  ],
  sections: [
    {
      heading: 'Use averages as a planning tool, not a promise',
      body: [
        'GOV.UK sets no minimum number of lessons. When the Department for Transport consulted on a minimum learning period in 2026, it cited studies in which learners averaged 37 to 52 hours with an instructor and 13 to 20 hours of practice with family or friends. Some learners need less, many need more.',
        'The important question is not whether you have reached a magic number. It is whether you can drive safely, legally, and independently across the range of situations your test and real driving can involve.',
      ],
    },
    {
      heading: 'What changes the number of lessons',
      body: [
        'Progress is affected by lesson frequency, private practice, road confidence, theory knowledge, anxiety, instructor fit, manual or automatic transmission, and how varied your driving experience is.',
        'Two-hour weekly lessons often build continuity better than occasional one-hour lessons, but the right pattern depends on concentration, budget, and instructor availability.',
      ],
      items: [
        {
          title: 'Private practice',
          body: 'Ready to Pass, the government’s learner campaign, says learners who combine lessons with private practice are 1.5 times more likely to pass. It has to be safe and legal, and build on what your instructor teaches.',
          href: '/guides/practising-with-family-and-friends',
        },
        {
          title: 'Instructor fit',
          body: 'A good instructor gives clear feedback and adapts lessons to your weak spots.',
          href: '/guides/how-to-find-a-driving-instructor',
        },
        {
          title: 'Test timing',
          body: 'Booking too early can create pressure; booking too late can drag out cost. Use your instructor’s view of when you will be ready.',
          href: '/guides/how-to-book-driving-test',
        },
      ],
    },
    {
      heading: 'Could there be a minimum learning period?',
      body: [
        'The government’s Road Safety Strategy, published in January 2026, committed to consult on a minimum learning period of 3 or 6 months for learner drivers. The consultation ran from 7 January to 11 May 2026.',
        'As of 13 December 2026 no outcome had been published, so nothing has changed yet: you can take your test as soon as you are ready and have a date.',
      ],
      items: [
        {
          title: 'New driver rules',
          body: 'The rules that apply once you pass, and what else the strategy proposed.',
          href: '/guides/new-driver-rules',
        },
      ],
    },
    {
      heading: 'How to tell you are getting close',
      body: [
        'You should be able to handle junctions, roundabouts, mirrors, signals, speed choice, meeting traffic, parking, and independent driving without repeated instructor prompts.',
        'Newdryve follows the 27 skills the DVSA practical test covers. Your instructor rates each one, and you can see how many are signed off and what to work on next, so the test decision is based on readiness rather than hope.',
      ],
    },
  ],
  faqs: [
    {
      q: 'Is there a minimum number of driving lessons?',
      a: 'No. GOV.UK sets no minimum. The government consulted in 2026 on a minimum learning period of 3 or 6 months, but no decision had been published by December 2026.',
    },
    {
      q: 'How many hours does the average learner need?',
      a: 'Studies cited by the Department for Transport found averages of 37 to 52 hours with an instructor, plus 13 to 20 hours of private practice.',
    },
    {
      q: 'Can I pass after 20 hours?',
      a: 'Some learners can, especially with strong private practice, but it is not a safe assumption. Let consistent independent driving decide.',
    },
    {
      q: 'Do automatic learners need fewer lessons?',
      a: 'Some do because there is less clutch and gear work, but road judgement still takes time. Automatic is not a shortcut around learning to drive safely.',
    },
    {
      q: 'When should I book my practical test?',
      a: 'When your instructor believes you have a realistic path to being test-ready by the date, allowing for local waiting times.',
    },
  ],
  related: [
    'guides/practising-with-family-and-friends',
    'guides/driving-lesson-cost',
    'guides/how-to-book-driving-test',
    'guides/manual-vs-automatic',
    'driving-lessons/norwich',
  ],
  sources: [g.govMinLearning, g.readyToPassToolkit, g.govLearning, g.govRoadSafetyStrategy],
};

const howToBook: SeoPage = {
  slug: 'guides/how-to-book-driving-test',
  title: 'How to Book Your Driving Test in 2026 | Newdryve Guide',
  description:
    'How to book a practical driving test in 2026: who can book, how many times you can change it, which centres you can move to, the fees, and booking at Norwich Peachman Way.',
  h1: 'How to book your driving test',
  kicker: 'Practical test booking',
  summary:
    'Book on GOV.UK yourself: since May 2026 only the learner can book or manage their test. You can change it twice, and only move it to one of the 3 centres nearest to where it is booked.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    {
      label: 'Car practical fee',
      value: '£62 on weekdays, £75 on evenings (from 4:30pm), weekends and bank holidays',
      source: g.govFees,
    },
    { label: 'Who can book', value: 'Only you, the learner, since 12 May 2026', source: g.govBookingRules2026 },
    { label: 'Changes allowed', value: '2 per booking, since 31 March 2026', source: g.govBookingRules2026 },
    { label: 'Notice to change or cancel', value: '10 full working days, or you lose the fee', source: g.govCancelTest },
    { label: 'Norwich test centre', value: 'Peachman Way' },
  ],
  sections: [
    {
      heading: 'Before you book',
      body: [
        'You need to have passed your theory test, and you need your UK driving licence number and a card to pay. The test costs £62 on a weekday, or £75 on an evening (from 4:30pm), weekend or bank holiday.',
        'Book only on GOV.UK. Since 12 May 2026 only the learner can book, change or cancel their own test, and it is against the law for anyone else to book it for you, your instructor included. Someone can still help you, as long as you are with them and do as many of the steps as you can yourself.',
        'Agree a date with your instructor first, and ask for their reference number: enter it when you book and the booking service checks they are free.',
        'New tests are released 24 weeks ahead, on Mondays at 6am.',
      ],
    },
    {
      heading: 'The 2026 booking rules',
      body: [
        'DVSA changed how car tests are booked during 2026, to stop third parties snapping up tests and reselling them for profit. These rules apply to every learner in England, Scotland and Wales.',
      ],
      items: [
        {
          title: 'Only you can book',
          body: 'Since 12 May 2026 only the learner can book or manage their test. Your instructor can no longer book it for you.',
        },
        {
          title: 'Two changes',
          body: 'Since 31 March 2026 you can change a booking twice. Changing the date and centre together counts as one change, and so does a swap. If DVSA moves your test, you get your 2 changes back. Once both are used, the only option is to cancel and book a new test.',
        },
        {
          title: 'The 3 nearest centres',
          body: 'Since 9 June 2026 you can only move your test to one of the 3 centres nearest to where it is booked, or back to the centre you first booked. From Norwich that is Lowestoft, Bury St Edmunds or King’s Lynn.',
          href: '/test-centres/norwich-peachman-way',
        },
        {
          title: 'No cancellation apps',
          body: 'Since 12 May 2026 cancellation-finder apps and bots are not allowed. Look for earlier dates yourself on GOV.UK.',
          href: '/guides/driving-test-waiting-times',
        },
      ],
    },
    {
      heading: 'Changing, cancelling and swapping',
      body: [
        'To change or cancel a car test you need to give 10 full working days’ notice, or you lose the fee. Working days are Monday to Saturday, not Sundays or public holidays. DVSA may refund a short-notice change for illness or injury, a bereavement, a school or college exam, or a stolen licence.',
        'You can swap your test with another learner, but only by phone: you both call DVSA separately on the same day, at least 10 full working days before the earlier test. You must both have a change left, the tests must be the same type and price, and both centres must meet the nearest-centres rule. Never give another learner your licence number or card details.',
        'If DVSA cancels your test with less than 3 full working days’ notice, for example because the examiner is ill, you can claim back out-of-pocket costs such as up to 2 hours of lessons, within 6 months. This does not cover cancellations for bad weather, light, your car or you.',
      ],
    },
    {
      heading: 'Choosing a test centre',
      body: [
        'Norwich car tests are taken at Peachman Way, on Broadland Business Park. The Jupiter Road centre in Hellesdon closed on 31 October 2026.',
        'Choose the centre before you book, because moving later is limited. A Norwich booking can only move to Lowestoft, Bury St Edmunds or King’s Lynn. If you want to test at Ipswich, for example, book it there from the start, and make sure your instructor can prepare you for its roads.',
      ],
      items: [
        {
          title: 'Compare centres',
          body: 'The test-centre hub compares local and regional options.',
          href: '/test-centres',
        },
        {
          title: 'Norwich pass rate',
          body: 'DVSA’s figures for Peachman Way and nearby centres.',
          href: '/guides/norwich-driving-test-pass-rate',
        },
        {
          title: 'Confirm readiness',
          body: 'Use your lessons and instructor feedback to decide whether the date is realistic.',
          href: '/guides/how-many-lessons-to-pass',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'Can my instructor book my driving test for me?',
      a: 'No. Since 12 May 2026 only the learner can book or manage their own test, and it is against the law for anyone else to book it for you. Someone can still help, as long as you are with them. Agree the date with your instructor, then book it yourself on GOV.UK.',
    },
    {
      q: 'How many times can I change my driving test?',
      a: 'Twice per booking, since 31 March 2026. Changing the date and the centre at the same time counts as one change. If DVSA moves your test, you get your changes back.',
    },
    {
      q: 'How much notice do I need to change or cancel my test?',
      a: '10 full working days, or you lose the fee. Sundays and public holidays do not count as working days.',
    },
    {
      q: 'What if I lost my theory test certificate number?',
      a: 'GOV.UK has a service to find your theory test pass certificate number.',
    },
    {
      q: 'Should I book before I am ready?',
      a: 'Only if your instructor agrees there is enough time to become test-ready by that date. Booking too early can waste money and add pressure.',
    },
  ],
  related: [
    'guides/driving-test-waiting-times',
    'test-centres/norwich-peachman-way',
    'guides/what-happens-on-the-driving-test',
    'guides/driving-test-day-checklist',
    'guides/how-many-lessons-to-pass',
  ],
  sources: [
    g.govBookTest,
    g.govBookingRules2026,
    g.govUnofficialBooking,
    g.govTestCentreMoves,
    g.govChangeTest,
    g.govCancelTest,
    g.govTenDays,
    g.govSwap,
    g.govExpenses,
    g.govFees,
    g.govTheoryPassNumber,
  ],
};

const waitingTimes: SeoPage = {
  slug: 'guides/driving-test-waiting-times',
  title: 'Driving Test Waiting Times in Norwich and the UK | Newdryve',
  description:
    'Driving test waiting times at Norwich Peachman Way and across Great Britain, what the 2026 booking rules changed, and how to look for an earlier test.',
  h1: 'Driving test waiting times in Norwich and the UK',
  kicker: 'Waiting-time guide',
  summary:
    'In November 2026 the median wait for a car test at Norwich Peachman Way was 10.7 weeks from booking, against 10.0 weeks across Great Britain. Here is what the figures mean, and how to look for an earlier date under the 2026 rules.',
  lastReviewed: REVIEWED,
  updatedNote: 'DVSA publishes these figures monthly. Live availability is only on the GOV.UK booking service.',
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Norwich Peachman Way', value: '10.7 weeks median wait, November 2026', source: g.dvsaCarData },
    { label: 'Great Britain', value: '10.0 weeks median wait, November 2026', source: g.dvsaCarData },
    { label: 'New tests released', value: '24 weeks ahead, on Mondays at 6am', source: g.govBookingRules2026 },
    { label: 'Cancellation apps', value: 'Not allowed since 12 May 2026', source: g.govUnofficialBooking },
  ],
  sections: [
    {
      heading: 'How long is the wait in Norwich?',
      body: [
        'DVSA publishes how long learners wait between booking and taking their test at every centre. In November 2026 the median wait at Norwich Peachman Way was 10.7 weeks, up from 9.0 weeks in September. 41% of Peachman Way tests were taken within 7 weeks of booking, and 27.5% more than 21 weeks after.',
        'Across Great Britain the median was 10.0 weeks. Nearby centres varied a lot: 5.4 weeks at Ipswich, 6.4 at King’s Lynn, 11.4 at Bury St Edmunds and 16.3 at Lowestoft.',
      ],
      items: [
        {
          title: 'Peachman Way',
          body: 'The pass rate, the address, and which centres a Norwich test can move to.',
          href: '/test-centres/norwich-peachman-way',
        },
        {
          title: 'Other centres',
          body: 'Compare the regional centres around Norwich.',
          href: '/test-centres',
        },
      ],
    },
    {
      heading: 'Why there can be a wait',
      body: [
        'Practical driving tests depend on examiner capacity, test-centre availability, learner demand, cancellations, and local disruption. A backlog in one area can push learners to nearby centres, which then affects those centres too.',
        'In 2026 DVSA also changed the booking rules to stop third parties snapping up tests and reselling them for profit. DVSA delivered almost 2 million car tests in the year to May 2026.',
      ],
    },
    {
      heading: 'Looking for an earlier test under the 2026 rules',
      body: [
        'Cancellation-finder apps and bots have not been allowed since 12 May 2026, and only you can book or change your test. To find an earlier date, check the GOV.UK service yourself: tests that other learners change or cancel go back on it at any time during the week, and new tests are released 24 weeks ahead, on Mondays at 6am.',
        'Think before you move. You can change a booking only twice, and only move it to one of the 3 centres nearest to where it is booked: from Norwich, that is Lowestoft, Bury St Edmunds or King’s Lynn. An earlier slot only helps if you are ready, and your instructor and their car are free.',
      ],
      items: [
        {
          title: 'Do not chase every centre',
          body: 'A different centre means unfamiliar roads, and every move uses one of your 2 changes.',
          href: '/test-centres',
        },
        {
          title: 'Keep lessons going',
          body: 'Keep improving while you wait, so you are ready if an earlier date comes up.',
          href: '/guides/how-many-lessons-to-pass',
        },
        {
          title: 'Book officially',
          body: 'Only on GOV.UK, and only by you.',
          href: '/guides/how-to-book-driving-test',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How long is the driving test wait in Norwich?',
      a: 'The median wait at Peachman Way in November 2026 was 10.7 weeks from booking to test, according to DVSA. Live dates are only on the GOV.UK booking service.',
    },
    {
      q: 'Can I use a driving test cancellation app?',
      a: 'No. Since 12 May 2026 apps and bots that look for test cancellations are not allowed. Check the GOV.UK service yourself.',
    },
    {
      q: 'Are driving test waiting times live?',
      a: 'The published figures are not live. The GOV.UK booking service is the place to check live availability.',
    },
    {
      q: 'Does a longer wait mean I should stop lessons?',
      a: 'Usually no. You may reduce frequency, but stopping completely can make you rusty and increase total cost later.',
    },
  ],
  related: [
    'guides/how-to-book-driving-test',
    'test-centres/norwich-peachman-way',
    'guides/norwich-driving-test-pass-rate',
    'test-centres',
    'guides/how-many-lessons-to-pass',
  ],
  sources: [g.dvsaCarData, g.govWaitData, g.govBookingRules2026, g.govUnofficialBooking, g.govBookTest],
};

/* ------------------------------------------------------------------------ */
/* New guides                                                               */
/* ------------------------------------------------------------------------ */

const norwichPassRate: SeoPage = {
  slug: 'guides/norwich-driving-test-pass-rate',
  title: 'Norwich Driving Test Pass Rate 2025–26 (Peachman Way) | Newdryve',
  description:
    'The official DVSA pass rate at Norwich Peachman Way: 61.7% from April 2025 to March 2026. First-time and automatic pass rates, the Norwich theory test pass rate, and nearby centres compared.',
  h1: 'Norwich driving test pass rate',
  kicker: 'Norwich test data',
  summary:
    'DVSA’s figures put the pass rate at Norwich Peachman Way at 61.7% from April 2025 to March 2026, from 12,541 car tests. Across Great Britain it was 50.0%.',
  lastReviewed: REVIEWED,
  updatedNote: 'DVSA updates pass rates by test centre once a year, in June. These are the figures for April 2025 to March 2026.',
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Norwich Peachman Way', value: '61.7% of car tests passed, April 2025 to March 2026', source: g.dvsaCarData },
    { label: 'Great Britain', value: '50.0% of car tests passed over the same year', source: g.dvsaCarData },
    { label: 'First attempts in Norwich', value: '63.1% passed first time (Great Britain: 50.5%)', source: g.dvsaCarData },
    { label: 'Norwich theory test centre', value: '47.6% passed (Great Britain: 44.8%)', source: g.dvsaCarData },
  ],
  sections: [
    {
      heading: 'The figures',
      body: [
        'DVSA publishes the number of car tests and passes at every centre. From April 2025 to March 2026, Norwich Peachman Way took 12,541 car tests and 7,740 were passes, a pass rate of 61.7%. The year before, it was 57.0%.',
        'Other websites quote quite different Norwich pass rates, because they use older years or a different centre. Until 2025 Norwich had two centres taking car tests: in April 2024 to March 2025, Jupiter Road’s car pass rate was 42.2%, against 57.0% at Peachman Way. Jupiter Road closed in October 2026. The figures here come straight from DVSA’s tables.',
      ],
      items: [
        {
          title: 'First attempts',
          body: '63.1% of learners taking their first test at Peachman Way passed (4,584 of 7,263). Across Great Britain: 50.5%.',
        },
        {
          title: 'Automatic tests',
          body: '55.4% of automatic tests at Peachman Way were passes (1,504 of 2,716). Across Great Britain: 44.6%.',
          href: '/guides/manual-vs-automatic',
        },
        {
          title: 'Theory test',
          body: 'At the Norwich theory test centre, 47.6% of 21,224 theory tests were passes. Across Great Britain: 44.8%.',
          href: '/guides/theory-test',
        },
      ],
    },
    {
      heading: 'How Norwich compares with nearby centres',
      body: [
        'Pass rates vary a lot between centres in Norfolk and Suffolk. These are DVSA’s car figures for April 2025 to March 2026.',
        'A Norwich test can only be moved to Lowestoft, Bury St Edmunds or King’s Lynn, the 3 centres nearest Peachman Way. Ipswich is not one of them, so you would need to book it there from the start.',
      ],
      items: [
        { title: 'Ipswich', body: '62.3% of 11,466 tests.' },
        { title: 'King’s Lynn', body: '51.9% of 6,694 tests.' },
        { title: 'Bury St Edmunds', body: '46.2% of 8,702 tests.' },
        { title: 'Lowestoft (Mobbs Way)', body: '43.3% of 7,603 tests.' },
      ],
    },
    {
      heading: 'What a pass rate does and does not tell you',
      body: [
        'A centre’s pass rate reflects who tests there and how ready they were, as well as the roads. It is not your own chance of passing, and a higher rate somewhere else is not a reason to book a centre whose roads you have never driven.',
        'What changes your chances is being ready: driving safely and independently, without prompts, on the kinds of roads you will meet. DVSA’s list of the most common faults is a good place to start.',
      ],
      items: [
        {
          title: 'Why people fail',
          body: 'The 10 most common reasons for failing, and what counts as a fail.',
          href: '/guides/why-people-fail-the-driving-test',
        },
        {
          title: 'What happens on the test',
          body: 'How the 35-minute test runs since the November 2025 changes.',
          href: '/guides/what-happens-on-the-driving-test',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'What is the pass rate at Norwich driving test centre?',
      a: '61.7% at Peachman Way from April 2025 to March 2026, from 12,541 car tests, according to DVSA. The Great Britain average was 50.0%.',
    },
    {
      q: 'What is the first-time pass rate in Norwich?',
      a: '63.1% at Peachman Way from April 2025 to March 2026, against 50.5% across Great Britain.',
    },
    {
      q: 'Is Norwich an easy test centre?',
      a: 'Its pass rate is above the national average, but that reflects who tests there as well as the roads. No test centre is easy if you are not ready.',
    },
    {
      q: 'Is the automatic test easier to pass in Norwich?',
      a: 'Not on the figures: 55.4% of automatic tests at Peachman Way were passes, against 61.7% for all car tests. The test itself is the same in either car.',
    },
    {
      q: 'What is the Norwich theory test pass rate?',
      a: '47.6% at the Norwich theory test centre from April 2025 to March 2026, against 44.8% across Great Britain.',
    },
  ],
  related: [
    'test-centres/norwich-peachman-way',
    'guides/why-people-fail-the-driving-test',
    'guides/driving-test-waiting-times',
    'guides/theory-test',
    'driving-lessons/norwich',
  ],
  sources: [g.dvsaCarData, g.govTestCentreMoves, g.govTestCentres],
};

const theoryTest: SeoPage = {
  slug: 'guides/theory-test',
  title: 'Theory Test in Norwich: Pass Mark, Questions and Centre | Newdryve',
  description:
    'How the car theory test works: 50 questions with a pass mark of 43, hazard perception with a pass mark of 44 out of 75, the £23 fee, what to bring, and the Norwich theory test centre on Surrey Street.',
  h1: 'The theory test, and taking it in Norwich',
  kicker: 'Theory test guide',
  summary:
    'The car theory test costs £23 and has two parts: 50 multiple-choice questions with a pass mark of 43, and 14 hazard perception clips with a pass mark of 44 out of 75. In Norwich you take it on Surrey Street.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Fee', value: '£23, booked on GOV.UK', source: g.govFees },
    { label: 'Multiple choice', value: 'Pass mark 43 out of 50, in 57 minutes', source: g.govTheoryTest },
    { label: 'Hazard perception', value: 'Pass mark 44 out of 75, from 14 clips', source: g.govTheoryTest },
    { label: 'Certificate lasts', value: '2 years', source: g.govTheoryTest },
    {
      label: 'Norwich theory test centre',
      value: 'First Floor, 25–27 Surrey Street, Norwich NR1 3NX',
      source: g.govFindTheoryCentre,
    },
  ],
  sections: [
    {
      heading: 'How the theory test works',
      body: [
        'You can take the theory test once you have a provisional licence and are old enough to drive, usually 17. It has two parts, and you must pass both at the same sitting.',
        'The multiple-choice part is 50 questions in 57 minutes, and the pass mark is 43. Three of the questions are about a short video clip. The hazard perception part is 14 video clips with developing hazards, one of which has two. You score up to 5 points for each hazard, depending on how early you spot it, and the pass mark is 44 out of 75.',
        'DVSA announced in August 2025 that questions on CPR and using a defibrillator will be added. The number of questions, the time, the cost and the pass mark stay the same.',
      ],
    },
    {
      heading: 'Booking and test day',
      body: [
        'Book on GOV.UK with your provisional licence number, an email address and a card. The test costs £23 on any day. You must have lived in Great Britain for at least 185 days in the 12 months before the day of your test.',
        'Bring your UK photocard licence, or a paper licence with a valid passport. Without the right documents your test is cancelled and you lose the fee. To change or cancel, you need to give 3 full working days’ notice.',
      ],
    },
    {
      heading: 'Taking it in Norwich',
      body: [
        'The Norwich theory test centre is on the first floor of 25–27 Surrey Street, NR1 3NX, in the city centre. Some websites still list an older address on Prince of Wales Road, so check the address on your booking confirmation.',
        'From April 2025 to March 2026, 47.6% of theory tests taken in Norwich were passes, against 44.8% across Great Britain. Other nearby theory test centres include Diss, Cromer, Lowestoft and Fakenham.',
      ],
      items: [
        {
          title: 'Norwich pass rates',
          body: 'The theory and practical pass rates in Norwich, compared with nearby centres.',
          href: '/guides/norwich-driving-test-pass-rate',
        },
      ],
    },
    {
      heading: 'After the theory test',
      body: [
        'Your pass certificate lasts 2 years. You need to pass the practical test within that time, or take the theory test again. If you fail, you get a letter showing which part you did not pass, but you take both parts again, at least 3 working days later.',
        'You do not need to wait for the theory test to start lessons: you only need it to book your practical test.',
      ],
      items: [
        {
          title: 'Book your practical test',
          body: 'The 2026 booking rules, fees and notice periods.',
          href: '/guides/how-to-book-driving-test',
        },
        {
          title: 'Get your provisional licence',
          body: 'You need it before you can book the theory test.',
          href: '/guides/provisional-driving-licence',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How many questions are on the theory test?',
      a: '50 multiple-choice questions in 57 minutes, then 14 hazard perception clips.',
    },
    {
      q: 'What is the pass mark for the theory test?',
      a: '43 out of 50 for the multiple-choice part, and 44 out of 75 for hazard perception. You need to pass both.',
    },
    {
      q: 'How long does a theory test pass last?',
      a: '2 years. If you have not passed your practical test by then, you take the theory test again.',
    },
    {
      q: 'Where is the theory test centre in Norwich?',
      a: 'First Floor, 25–27 Surrey Street, Norwich NR1 3NX. Check the address on your booking confirmation.',
    },
    {
      q: 'Can I have driving lessons before my theory test?',
      a: 'Yes. You need a provisional licence to start lessons. You only need the theory pass to book your practical test.',
    },
  ],
  related: [
    'guides/provisional-driving-licence',
    'guides/how-to-book-driving-test',
    'guides/norwich-driving-test-pass-rate',
    'guides/how-many-lessons-to-pass',
  ],
  sources: [g.govTheoryTest, g.govBookTheory, g.govFees, g.govFindTheoryCentre, g.dvsaCarData, g.govCprQuestions],
};

const provisionalLicence: SeoPage = {
  slug: 'guides/provisional-driving-licence',
  title: 'How to Get a Provisional Driving Licence | Newdryve',
  description:
    'When you can apply for a provisional driving licence, what it costs (£34 online), what you need, how long it takes and when you can start driving lessons.',
  h1: 'How to get your provisional driving licence',
  kicker: 'Getting started',
  summary:
    'You can apply for a provisional licence from 15 years and 9 months old, and start driving a car at 17. It costs £34 online and should arrive within a week.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Cost', value: '£34 online, £43 by post', source: g.govLicenceFees },
    { label: 'Arrives', value: 'Usually within 1 week when you apply online', source: g.govProvisional },
    { label: 'Apply from', value: 'Age 15 and 9 months', source: g.govProvisional },
    { label: 'Drive a car from', value: 'Age 17, or 16 with the enhanced rate of PIP mobility', source: g.govLearning },
  ],
  sections: [
    {
      heading: 'Who can apply',
      body: [
        'You can apply from 15 years and 9 months old, and drive a car from 17. If you get the enhanced rate of the mobility component of Personal Independence Payment (PIP), you can drive a car from 16.',
        'You must be able to read a number plate from 20 metres away, and have permission to live in Great Britain for at least 185 days.',
      ],
    },
    {
      heading: 'How to apply',
      body: [
        'Apply online on GOV.UK for £34. You sign in with a GOV.UK One Login, and you may be asked for photo ID, usually a passport, and your address. Your licence should arrive within a week, but it can take longer if DVLA needs to make extra checks.',
        'You can also apply by post with form D1 from a Post Office, for £43.',
      ],
    },
    {
      heading: 'Once it arrives',
      body: [
        'With your provisional licence you can take lessons with an instructor, practise with a family member or friend who meets the rules, and book your theory test.',
        'Whenever you drive, you need L plates on the front and back of the car (or D plates in Wales), insurance, and a supervisor with you. You cannot drive on a motorway, except with an approved driving instructor in a car with dual controls.',
      ],
      items: [
        {
          title: 'The theory test',
          body: 'Questions, pass marks and the Norwich test centre.',
          href: '/guides/theory-test',
        },
        {
          title: 'Practising with family or friends',
          body: 'Who can supervise you, insurance and the other rules.',
          href: '/guides/practising-with-family-and-friends',
        },
        {
          title: 'Finding an instructor',
          body: 'What to check before you book your first lesson.',
          href: '/guides/how-to-find-a-driving-instructor',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How old do I have to be to get a provisional licence?',
      a: 'You can apply at 15 years and 9 months. You can drive a car from 17, or from 16 if you get the enhanced rate of the PIP mobility component.',
    },
    {
      q: 'How much is a provisional driving licence?',
      a: '£34 if you apply online, or £43 by post.',
    },
    {
      q: 'How long does a provisional licence take to arrive?',
      a: 'Usually within a week if you apply online. It can take longer if DVLA needs to make extra checks.',
    },
    {
      q: 'Do I need to pass my theory test before my first lesson?',
      a: 'No. Once you have your provisional licence and are old enough to drive, you can start lessons. You need the theory pass to book your practical test.',
    },
  ],
  related: [
    'guides/theory-test',
    'guides/practising-with-family-and-friends',
    'guides/driving-lesson-cost',
    'guides/how-to-find-a-driving-instructor',
  ],
  sources: [g.govProvisional, g.govLicenceFees, g.govLearning],
};

const whatHappensOnTest: SeoPage = {
  slug: 'guides/what-happens-on-the-driving-test',
  title: 'What Happens on the Driving Test in 2026 | Newdryve',
  description:
    'How the practical driving test runs since the November 2025 changes: about 35 minutes, the eyesight check, show me tell me questions, independent driving, stops and manoeuvres.',
  h1: 'What happens on the driving test',
  kicker: 'Practical test guide',
  summary:
    'The car test lasts about 35 minutes. Since 24 November 2025 independent driving can run for the whole test, there are 3 stops instead of 4, and the emergency stop comes up in about 1 test in 7.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Length', value: 'About 35 minutes', source: g.govWhatHappens },
    {
      label: 'Independent driving',
      value: '20 to 35 minutes, following a sat nav, traffic signs or both',
      source: g.govWhatHappens,
    },
    {
      label: 'To pass',
      value: 'No more than 15 driving faults, and no serious or dangerous faults',
      source: g.govFaultsResult,
    },
    { label: 'Emergency stop', value: 'In about 1 test in 7, since November 2025', source: g.dvsaTestChanges },
  ],
  sections: [
    {
      heading: 'The start: eyesight and a tell me question',
      body: [
        'First you read a number plate from 20 metres away. If you cannot, the test ends there. Then, before you drive, the examiner asks a “tell me” question about how you would carry out a safety check on the car.',
      ],
    },
    {
      heading: 'On the road',
      body: [
        'You drive in a range of road and traffic conditions while the examiner gives you directions. For 20 to 35 minutes you drive independently, following directions from the examiner’s sat nav, traffic signs, or both. You cannot use your own sat nav.',
        'While you are driving, the examiner asks a “show me” question, such as how you would wash the windscreen.',
      ],
      items: [
        {
          title: 'Show me, tell me questions',
          body: 'All 21 questions the examiner can ask.',
          href: '/guides/show-me-tell-me-questions',
        },
      ],
    },
    {
      heading: 'Stops and manoeuvres',
      body: [
        'You make 3 stops: a normal stop at the side of the road, pulling out from behind a parked vehicle, and a hill start. In about 1 test in 7 you also do an emergency stop.',
        'You do one of three manoeuvres: parallel park at the side of the road; park in a bay, either driving in and reversing out or reversing in and driving out; or pull up on the right-hand side of the road, reverse about 2 car lengths and rejoin the traffic.',
      ],
    },
    {
      heading: 'What changed in November 2025',
      body: [
        'DVSA changed the test on 24 November 2025. Independent driving can now run for the whole test, the number of stops went from 4 to 3, and the emergency stop went from about 1 test in 3 to about 1 in 7. The manoeuvres did not change.',
        'Guides that say the test lasts 40 minutes, or that independent driving lasts about 20 minutes, are out of date.',
      ],
    },
    {
      heading: 'Your result',
      body: [
        'You pass if you make no more than 15 driving faults and no serious or dangerous faults. If you get the show me or tell me question wrong, or both, you get 1 driving fault.',
      ],
      items: [
        {
          title: 'Why people fail',
          body: 'DVSA’s 10 most common reasons for failing.',
          href: '/guides/why-people-fail-the-driving-test',
        },
        {
          title: 'If you fail',
          body: 'How soon you can retake it, and whether you can appeal.',
          href: '/guides/failed-driving-test-what-next',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How long is the driving test?',
      a: 'About 35 minutes, since the changes on 24 November 2025.',
    },
    {
      q: 'How many minors can you get on a driving test?',
      a: 'Up to 15 driving faults (minors). One serious or dangerous fault is a fail.',
    },
    {
      q: 'Is there always an emergency stop on the driving test?',
      a: 'No. Since November 2025 it comes up in about 1 test in 7.',
    },
    {
      q: 'Which manoeuvre will I get on my test?',
      a: 'One of three: parallel parking, bay parking, or pulling up on the right and reversing about 2 car lengths. You will not know which until the test.',
    },
    {
      q: 'Can I use my own sat nav on the test?',
      a: 'No. During independent driving you follow the examiner’s sat nav, traffic signs or both.',
    },
  ],
  related: [
    'guides/show-me-tell-me-questions',
    'guides/why-people-fail-the-driving-test',
    'guides/driving-test-day-checklist',
    'guides/failed-driving-test-what-next',
  ],
  sources: [g.govWhatHappens, g.dvsaTestChanges, g.govFaultsResult],
};

const showMeTellMe: SeoPage = {
  slug: 'guides/show-me-tell-me-questions',
  title: 'Show Me Tell Me Questions: All 21 for the Car Test | Newdryve',
  description:
    'All 14 tell me and 7 show me questions from the car driving test, when the examiner asks them, and what a wrong answer costs.',
  h1: 'Show me, tell me questions',
  kicker: 'Practical test guide',
  summary:
    'On the car test you are asked one “tell me” question before you drive and one “show me” question while you drive. The examiner picks them from DVSA’s list of 14 tell me and 7 show me questions.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Tell me', value: 'One question before you drive, from a list of 14', source: g.govShowMe },
    { label: 'Show me', value: 'One question while you drive, from a list of 7', source: g.govShowMe },
    { label: 'Wrong answer', value: 'One driving fault, for one or both', source: g.govFaultsResult },
    { label: 'List last changed', value: 'December 2017', source: g.govShowMe },
  ],
  sections: [
    {
      heading: 'Tell me questions',
      body: [
        'Before you drive, the examiner asks you to explain how you would carry out one of these safety checks. GOV.UK lists the answer DVSA expects for each.',
      ],
      items: [
        { title: 'Brakes', body: 'How you would check the brakes are working before starting a journey.' },
        { title: 'Tyre pressures', body: 'Where you would find the recommended tyre pressures for the car, and how to check them.' },
        { title: 'Head restraint', body: 'How you would adjust the head restraint correctly.' },
        { title: 'Tyre tread', body: 'How you would check the tyres have enough tread (at least 1.6mm) and are safe to use.' },
        { title: 'Headlights and tail lights', body: 'How you would check the headlights and tail lights are working.' },
        { title: 'Anti-lock brakes', body: 'How you would know there was a problem with the anti-lock braking system.' },
        { title: 'Indicators', body: 'How you would check the direction indicators are working.' },
        { title: 'Brake lights', body: 'How you would check the brake lights are working.' },
        { title: 'Power steering', body: 'How you would check the power-assisted steering is working before a journey.' },
        { title: 'Rear fog light', body: 'How you would switch on the rear fog light, and when you would use it.' },
        { title: 'Main beam', body: 'How you would switch from dipped to main beam, and how you would know main beam is on.' },
        { title: 'Engine oil', body: 'With the bonnet open: how you would check the engine has enough oil.' },
        { title: 'Coolant', body: 'With the bonnet open: how you would check the engine has enough coolant.' },
        { title: 'Brake fluid', body: 'With the bonnet open: how you would check there is enough brake fluid.' },
      ],
    },
    {
      heading: 'Show me questions',
      body: [
        'While you are driving, the examiner asks you to show how you would use one of these controls. Do it safely, keeping control of the car.',
      ],
      items: [
        { title: 'Rear windscreen', body: 'Show how you would wash and clean the rear windscreen.' },
        { title: 'Front windscreen', body: 'Show how you would wash and clean the front windscreen.' },
        { title: 'Dipped headlights', body: 'Show how you would switch on your dipped headlights.' },
        { title: 'Rear demister', body: 'Show how you would set the rear demister.' },
        { title: 'Horn', body: 'Show how you would use the horn.' },
        { title: 'Front demister', body: 'Show how you would demist the front windscreen.' },
        { title: 'Side window', body: 'Show how you would open and close the side window.' },
      ],
    },
    {
      heading: 'How to practise them',
      body: [
        'Practise in the car you will take your test in, because controls are in different places in different cars. Ask your instructor to include one or two in each lesson until you can answer all 21 without thinking.',
        'Getting one or both wrong is a single driving fault, not a fail on its own.',
      ],
      items: [
        {
          title: 'What happens on the test',
          body: 'Where the questions fit in the 35-minute test.',
          href: '/guides/what-happens-on-the-driving-test',
        },
        {
          title: 'Test day checklist',
          body: 'What to bring, and the rules your car must meet.',
          href: '/guides/driving-test-day-checklist',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How many show me tell me questions are there?',
      a: '21: 14 tell me questions and 7 show me questions. You are asked one of each.',
    },
    {
      q: 'What happens if I get a show me tell me question wrong?',
      a: 'You get 1 driving fault, whether you get one question wrong or both. It is not a fail on its own.',
    },
    {
      q: 'When are the show me tell me questions asked?',
      a: 'The tell me question at the start, before you drive. The show me question while you are driving.',
    },
    {
      q: 'Have the show me tell me questions changed?',
      a: 'DVSA’s list was last updated in December 2017.',
    },
  ],
  related: [
    'guides/what-happens-on-the-driving-test',
    'guides/driving-test-day-checklist',
    'guides/why-people-fail-the-driving-test',
  ],
  sources: [g.govShowMe, g.govFaultsResult, g.govWhatHappens],
};

const whyPeopleFail: SeoPage = {
  slug: 'guides/why-people-fail-the-driving-test',
  title: 'Top 10 Reasons People Fail the Driving Test | Newdryve',
  description:
    'The 10 most common reasons learners fail the car driving test, from DVSA’s figures, what counts as a fail, and how to practise for them.',
  h1: 'Why people fail the driving test',
  kicker: 'Practical test guide',
  summary:
    'The most common reason for failing the car test is not making effective observations at junctions. Here are DVSA’s top 10, and what counts as a fail.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Pass rate', value: '50.0% of car tests in Great Britain, April 2025 to March 2026', source: g.dvsaCarData },
    { label: 'Most common fail', value: 'Observations at junctions', source: g.govTopTen },
    {
      label: 'To pass',
      value: 'No more than 15 driving faults, and no serious or dangerous faults',
      source: g.govFaultsResult,
    },
  ],
  sections: [
    {
      heading: 'What counts as a fail',
      body: [
        'The examiner marks three kinds of fault. A driving fault, or minor, is not potentially dangerous on its own, but making the same one again and again can become a serious fault. A serious fault is something potentially dangerous. A dangerous fault involves actual danger to you, the examiner, the public or property.',
        'You pass with no more than 15 driving faults and no serious or dangerous faults.',
      ],
    },
    {
      heading: 'The top 10 reasons for failing',
      body: ['DVSA lists the faults that most often lead to a fail. From April 2024 to March 2025 they were, in order:'],
      items: [
        { title: '1. Observations at junctions', body: 'Not looking properly, or misjudging other traffic, before emerging.' },
        { title: '2. Mirrors when changing direction', body: 'Not checking the mirrors before turning or changing lanes.' },
        { title: '3. Moving off safely', body: 'Pulling away without proper observation, including blind spots.' },
        { title: '4. Turning right at junctions', body: 'Poor position when turning right.' },
        { title: '5. Traffic lights', body: 'Not responding correctly to traffic lights.' },
        { title: '6. Steering control', body: 'Not steering smoothly or at the right time.' },
        { title: '7. Road markings', body: 'Not following road markings, such as lane arrows.' },
        { title: '8. Traffic signs', body: 'Missing or not responding to traffic signs.' },
        { title: '9. Positioning in normal driving', body: 'Not keeping a safe position on the road.' },
        { title: '10. Safe and reasonable speed', body: 'Not driving at a speed that suits the road and conditions.' },
      ],
    },
    {
      heading: 'How to practise for them',
      body: [
        'Most of the top 10 are about observation and judgement rather than car control. Practise junctions, roundabouts and lane choice until you make the checks without being prompted.',
        'In Newdryve, your instructor rates each of the 27 skills the test covers on DVSA’s scale, so you can see which still need work before you book.',
      ],
      items: [
        {
          title: 'What happens on the test',
          body: 'How the 35-minute test runs since November 2025.',
          href: '/guides/what-happens-on-the-driving-test',
        },
        {
          title: 'If you fail',
          body: 'How soon you can retake it, and how to use the feedback.',
          href: '/guides/failed-driving-test-what-next',
        },
        {
          title: 'Norwich pass rate',
          body: 'DVSA’s figures for Peachman Way and nearby centres.',
          href: '/guides/norwich-driving-test-pass-rate',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'What is the most common reason for failing the driving test?',
      a: 'Not making effective observations at junctions, according to DVSA’s figures for April 2024 to March 2025.',
    },
    {
      q: 'How many minors are you allowed on a driving test?',
      a: '15. A 16th driving fault, or any serious or dangerous fault, is a fail.',
    },
    {
      q: 'What is the driving test pass rate?',
      a: 'Across Great Britain, 50.0% of car tests were passes from April 2025 to March 2026. At Norwich Peachman Way it was 61.7%.',
    },
  ],
  related: [
    'guides/what-happens-on-the-driving-test',
    'guides/failed-driving-test-what-next',
    'guides/norwich-driving-test-pass-rate',
    'guides/how-many-lessons-to-pass',
  ],
  sources: [g.govTopTen, g.govFaultsResult, g.dvsaCarData],
};

const testDayChecklist: SeoPage = {
  slug: 'guides/driving-test-day-checklist',
  title: 'Driving Test Day Checklist: What to Take | Newdryve',
  description:
    'What to take to your driving test, the rules your car must meet if you use your own, and what happens if you forget your licence.',
  h1: 'Driving test day: what to take and what your car needs',
  kicker: 'Practical test guide',
  summary:
    'Take your UK driving licence and a car that meets the rules. If you forget your licence, your test is cancelled and you do not get your money back.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Bring', value: 'Your UK driving licence and a suitable car', source: g.govWhatToTake },
    { label: 'Forget your licence', value: 'Test cancelled, no refund', source: g.govWhatToTake },
    { label: 'Your own car', value: 'Allowed if it meets DVSA’s rules', source: g.govOwnCar },
    {
      label: 'Theory certificate',
      value: 'Only needed if you took the theory test in Northern Ireland',
      source: g.govWhatToTake,
    },
  ],
  sections: [
    {
      heading: 'What to take',
      body: [
        'Bring your UK photocard driving licence. If you have an old-style paper licence, bring it with a valid passport. You do not need your theory test certificate, unless you took the theory test in Northern Ireland.',
        'If you forget your licence, the test is cancelled and you lose the fee. If you lose it before the test, apply for a replacement straight away: it can take up to 15 days to arrive. You do not need to replace a lost theory certificate; the examiner checks your pass.',
        'You also need a car. Most people use their instructor’s, but you can use your own if it meets the rules below.',
      ],
    },
    {
      heading: 'If you use your own car',
      body: [
        'If your car does not meet DVSA’s rules, the test is cancelled and you have to pay again.',
        'Dual controls are not needed in your own car, but a hire car must have them. Some cars cannot be used at all, including panel vans, the BMW Mini convertible, the Smart Fortwo (2-door), the Toyota iQ and Polestar 4 and 5, and some recalled models need proof the recall work was done. Check GOV.UK before test day.',
      ],
      items: [
        { title: 'Legal to drive', body: 'Taxed, insured for a driving test, and with an MOT if it is over 3 years old.' },
        { title: 'No warning lights', body: 'No warning lights showing safety issues, such as the airbag warning light.' },
        { title: 'Safe tyres', body: 'Legal tyres, and no space-saver spare fitted.' },
        { title: 'Set up for the examiner', body: 'An extra interior mirror for the examiner, and a passenger seatbelt and head restraint.' },
        {
          title: 'The right kind of car',
          body: 'Four wheels, able to reach 62mph, an mph speedometer, and a maximum authorised mass of no more than 3,500kg.',
        },
        { title: 'L plates', body: 'On the front and back of the car (L or D plates in Wales).' },
      ],
    },
    {
      heading: 'On the day',
      body: [
        'Arrive in good time, and drive for a while beforehand so the test is not your first drive of the day.',
        'If DVSA cancels your test, you are sent a new date, which you can change. If it cancels with less than 3 full working days’ notice, for a reason other than bad weather, light, your car or you, you can claim back out-of-pocket costs such as up to 2 hours of lessons. If the test is cancelled for bad weather, DVSA rebooks you automatically.',
      ],
      items: [
        {
          title: 'What happens on the test',
          body: 'The eyesight check, questions, stops and manoeuvres.',
          href: '/guides/what-happens-on-the-driving-test',
        },
        {
          title: 'Peachman Way',
          body: 'The Norwich test centre: address and pass rate.',
          href: '/test-centres/norwich-peachman-way',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'What do I need to take to my driving test?',
      a: 'Your UK driving licence, and a car that meets the rules. If you have a paper licence, bring your passport too.',
    },
    {
      q: 'What happens if I forget my driving licence?',
      a: 'Your test is cancelled and you do not get the fee back.',
    },
    {
      q: 'Do I need my theory certificate for my driving test?',
      a: 'No, unless you took your theory test in Northern Ireland.',
    },
    {
      q: 'Can I use my own car for my driving test?',
      a: 'Yes, if it meets DVSA’s rules: taxed, insured for a test, an MOT if needed, no warning lights, legal tyres, an extra mirror for the examiner and L plates.',
    },
    {
      q: 'Does my car need dual controls for the driving test?',
      a: 'Your own car does not. A hire car does.',
    },
  ],
  related: [
    'guides/what-happens-on-the-driving-test',
    'guides/show-me-tell-me-questions',
    'test-centres/norwich-peachman-way',
    'guides/failed-driving-test-what-next',
  ],
  sources: [g.govWhatToTake, g.govOwnCar, g.govExpenses],
};

const practisingWithFamily: SeoPage = {
  slug: 'guides/practising-with-family-and-friends',
  title: 'Practising Driving with Family or Friends: The Rules | Newdryve',
  description:
    'The rules for private driving practice in Great Britain: who can supervise a learner, insurance, L plates, motorways, night driving, phones and payment.',
  h1: 'Practising with family or friends: the rules',
  kicker: 'Learning to drive',
  summary:
    'Your supervisor must be 21 or over and have held a full licence for 3 years. You need insurance and L plates, you can never drive alone, and you cannot go on a motorway with them.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    {
      label: 'Supervisor',
      value: 'Aged 21 or over, with a full licence held for 3 years',
      source: g.legislationSupervisor,
    },
    {
      label: 'Lessons and practice together',
      value: '1.5 times more likely to pass than lessons alone',
      source: g.readyToPassToolkit,
    },
    {
      label: 'Motorways',
      value: 'Only with an approved driving instructor in a dual-control car',
      source: g.govMotorways2018,
    },
    { label: 'Handheld phone', value: '6 points and a £200 fine', source: g.govPhones },
  ],
  sections: [
    {
      heading: 'Who can supervise you',
      body: [
        'Your supervisor must be 21 or over, qualified to drive the type of car you are learning in (a manual licence for a manual car), and have held a full licence for 3 years. That can be a UK licence, or one from the EU, Switzerland, Norway, Iceland or Liechtenstein.',
        'They must be within the drink-drive limit, and it is illegal for them to use a handheld phone while supervising you. They cannot take any payment for supervising, not even fuel money, unless they are an approved driving instructor. Supervising without meeting the rules can mean a fine of up to £1,000 and up to 6 penalty points.',
      ],
    },
    {
      heading: 'Insurance and L plates',
      body: [
        'You must be insured: either take out your own learner policy, or be added to the car owner’s policy. Some insurers require the supervisor to be over 25. Driving without insurance can mean an unlimited fine, up to 8 penalty points and a possible ban.',
        'Display L plates on the front and back of the car (or D plates in Wales). Driving without them can mean up to 6 points.',
      ],
    },
    {
      heading: 'Where and when you can drive',
      body: ['With a supervisor who meets the rules, you can drive at any time of day or night.'],
      items: [
        { title: 'Night driving', body: 'Allowed, at any time of day or night, as long as you are supervised.' },
        { title: 'Driving alone', body: 'Never. You must always have a supervisor with you until you pass.' },
        {
          title: 'Motorways',
          body: 'Only with an approved driving instructor in a car with dual controls. Never with family or friends.',
        },
        {
          title: 'Phones',
          body: 'Holding a phone or sat nav while driving is illegal, for you and your supervisor: 6 points and a £200 fine. Hands-free in a holder is allowed.',
        },
      ],
    },
    {
      heading: 'Making practice count',
      body: [
        'Ready to Pass, the government’s learner campaign, says learners who combine lessons with private practice are 1.5 times more likely to pass. Practise what your instructor has taught you, so you build the same habits.',
        'In Newdryve you can see which skills your instructor has signed off and which are still in progress, which makes it easy to choose what to practise between lessons.',
      ],
      items: [
        {
          title: 'How many lessons',
          body: 'The averages, and how to tell when you are ready.',
          href: '/guides/how-many-lessons-to-pass',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'Who can supervise a learner driver?',
      a: 'Someone aged 21 or over, qualified for that type of car, who has held a full licence for 3 years. They cannot take any payment, not even for fuel.',
    },
    {
      q: 'Can a learner driver drive at night?',
      a: 'Yes. You can drive at any time, day or night, with a supervisor.',
    },
    {
      q: 'Can learner drivers go on the motorway?',
      a: 'Only with an approved driving instructor in a car with dual controls. Not with family or friends.',
    },
    {
      q: 'Can a learner driver drive alone?',
      a: 'No. You must always be supervised until you pass your test.',
    },
    {
      q: 'Do I need my own insurance to practise?',
      a: 'You must be insured, either with your own learner policy or by being added to the owner’s policy.',
    },
  ],
  related: [
    'guides/provisional-driving-licence',
    'guides/how-many-lessons-to-pass',
    'guides/new-driver-rules',
    'guides/driving-lesson-cost',
  ],
  sources: [
    g.govPracticeFamily,
    g.legislationSupervisor,
    g.readyToPassSupervising,
    g.govMotorways2018,
    g.govPhones,
    g.readyToPassToolkit,
  ],
};

const failedTest: SeoPage = {
  slug: 'guides/failed-driving-test-what-next',
  title: 'Failed Your Driving Test? What Happens Next | Newdryve',
  description:
    'What to do after failing your driving test: how soon you can retake it, what it costs, whether you can appeal, and how to use the feedback.',
  h1: 'Failed your driving test? What happens next',
  kicker: 'Practical test guide',
  summary:
    'Half of car tests in Great Britain end in a fail, so you are far from alone. You can book another test straight away, for a date at least 10 working days later.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Pass rate', value: '50.0% of car tests in Great Britain, April 2025 to March 2026', source: g.dvsaCarData },
    {
      label: 'Retest fee',
      value: '£62 on weekdays, £75 on evenings, weekends and bank holidays',
      source: g.govFees,
    },
    { label: 'Earliest retest', value: '10 working days after your test', source: g.govFaultsResult },
    {
      label: 'Changing the result',
      value: 'Not possible; you can complain if the test was not run properly',
      source: g.govFaultsResult,
    },
  ],
  sections: [
    {
      heading: 'Booking another test',
      body: [
        'You can book another test straight away, but the date must be at least 10 working days after the test you failed. You pay the full fee again: £62 on a weekday, or £75 on an evening, weekend or bank holiday.',
        'Book it yourself on GOV.UK: since May 2026 only the learner can book a test. Talk to your instructor about a realistic date first.',
      ],
      items: [
        {
          title: 'Booking rules',
          body: 'Who can book, changes and notice periods.',
          href: '/guides/how-to-book-driving-test',
        },
        {
          title: 'Waiting times',
          body: 'How long the wait is in Norwich.',
          href: '/guides/driving-test-waiting-times',
        },
      ],
    },
    {
      heading: 'Using the feedback',
      body: [
        'At the end of the test the examiner explains the faults you made. Share them with your instructor and plan your next lessons around the ones that failed you.',
        'Look at DVSA’s list of the most common reasons for failing. Most are about observation and judgement at junctions, which improve with practice.',
      ],
      items: [
        {
          title: 'Why people fail',
          body: 'DVSA’s top 10, and what counts as a fail.',
          href: '/guides/why-people-fail-the-driving-test',
        },
        {
          title: 'Practising between lessons',
          body: 'The rules for practising with family or friends.',
          href: '/guides/practising-with-family-and-friends',
        },
      ],
    },
    {
      heading: 'Can you appeal?',
      body: [
        'You cannot appeal to have the result changed. If you think the examiner did not follow the law, you can complain to DVSA, which may give you a refund or a free retest.',
        'You can also appeal to a court if the test was not carried out according to the regulations: within 6 months in England and Wales, or 21 days in Scotland.',
      ],
    },
  ],
  faqs: [
    {
      q: 'How soon can I retake my driving test?',
      a: 'The new test must be at least 10 working days after the one you failed. You can book it straight away.',
    },
    {
      q: 'Can I appeal a driving test fail?',
      a: 'Not to change the result. If the examiner did not follow the law, you can complain to DVSA, which may refund you or give you a free retest.',
    },
    {
      q: 'Do I have to pay again after failing?',
      a: 'Yes, the full fee: £62 on a weekday or £75 on an evening, weekend or bank holiday.',
    },
    {
      q: 'Will the Newdryve app tell me if I failed?',
      a: 'No. Your instructor records every result, but the app only sends you a notification for a pass.',
    },
  ],
  related: [
    'guides/why-people-fail-the-driving-test',
    'guides/how-to-book-driving-test',
    'guides/driving-test-waiting-times',
    'guides/what-happens-on-the-driving-test',
  ],
  sources: [g.govFaultsResult, g.govFees, g.govTopTen, g.dvsaCarData, g.govBookingRules2026],
};

const studentsInNorwich: SeoPage = {
  slug: 'guides/learning-to-drive-as-a-student-in-norwich',
  title: 'Learning to Drive as a Student in Norwich (UEA and NUA) | Newdryve',
  description:
    'For UEA and Norwich University of the Arts students learning to drive: your provisional licence, lessons around your timetable, the Norwich test centres, parking at UEA, and driving on a licence from home.',
  h1: 'Learning to drive as a student in Norwich',
  kicker: 'Students',
  summary:
    'You can do all of it in Norwich: lessons, the theory test on Surrey Street and the practical test at Peachman Way. Here is what UEA and NUA students need to know, including international students.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Pass rate at Peachman Way', value: '61.7%, April 2025 to March 2026', source: g.dvsaCarData },
    {
      label: 'Licence from home',
      value: 'Usually valid for 12 months after you become resident',
      source: g.govNonGb,
    },
    { label: 'Theory test centre', value: 'Surrey Street, Norwich city centre', source: g.govFindTheoryCentre },
    { label: 'Practical test centre', value: 'Peachman Way, Broadland Business Park', source: g.govTestCentres },
  ],
  sections: [
    {
      heading: 'Getting started at university',
      body: [
        'You need a provisional licence before your first lesson. You can apply online for £34 if you have permission to live in Great Britain for at least 185 days.',
        'Then book your theory test at the Norwich centre on Surrey Street, and start lessons. You do not need the theory pass to start, only to book the practical test.',
      ],
      items: [
        {
          title: 'Provisional licence',
          body: 'Who can apply, the cost and how long it takes.',
          href: '/guides/provisional-driving-licence',
        },
        {
          title: 'The theory test',
          body: 'Questions, pass marks and the Norwich centre.',
          href: '/guides/theory-test',
        },
      ],
    },
    {
      heading: 'Fitting lessons around your timetable',
      body: [
        'Lessons work best when they are regular. Pick an instructor whose availability fits your timetable, and keep going through term rather than stopping for weeks at a time.',
        'In Newdryve you see each instructor’s real availability and book a time that fits, with a pick-up point of your choice, such as your campus or your house. Your progress stays with you if you change instructor, for example when you go home for the holidays.',
      ],
      items: [
        {
          title: 'What lessons cost',
          body: 'How to budget for lessons and test fees.',
          href: '/guides/driving-lesson-cost',
        },
        {
          title: 'Lessons in Norwich',
          body: 'Instructors and areas covered in Norwich.',
          href: '/driving-lessons/norwich',
        },
      ],
    },
    {
      heading: 'Cars and parking at UEA',
      body: [
        'You do not need a car to learn: your lessons are in your instructor’s car. If you do bring one, check UEA’s parking rules first. UEA says students with accessibility needs get priority for parking permits, and its vehicle regulations (2019 version) say permits may not automatically be available to undergraduate or taught postgraduate students, or to students living within 1.5 miles.',
        'Students can park free at the Costessey Park and Ride.',
      ],
    },
    {
      heading: 'International students',
      body: [
        'If you hold a licence from outside the EU and EEA, you can usually drive small vehicles in Great Britain for 12 months after you become resident. After that you need a GB licence.',
        'If your licence is from a designated country, such as Australia, Canada, Hong Kong, Japan, New Zealand or South Korea, you can exchange it without a test. If it is from anywhere else, you need a provisional licence and must pass the theory and practical tests. You must have lived in Great Britain for at least 185 days in the 12 months before you take either test.',
      ],
      items: [
        {
          title: 'Driving on a foreign licence',
          body: 'The full rules, the designated countries and EU licences.',
          href: '/guides/driving-in-the-uk-on-a-foreign-licence',
        },
        {
          title: 'An instructor who speaks your language',
          body: 'Learners can choose from 38 languages when they set up Newdryve, and are matched with instructors who speak them.',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'Can I learn to drive while at university in Norwich?',
      a: 'Yes. You need a provisional licence and, if you are from outside the UK, permission to live here for at least 185 days. Lessons, the theory test and the practical test can all be taken in Norwich.',
    },
    {
      q: 'Can students park at UEA?',
      a: 'Not always. UEA gives students with accessibility needs priority for permits, and its rules say undergraduates may not get one automatically. Students can park free at the Costessey Park and Ride.',
    },
    {
      q: 'Can I drive in the UK on my licence from home?',
      a: 'Usually for 12 months after you become resident. Then you either exchange it, if your country is on the designated list, or take the GB tests.',
    },
    {
      q: 'Where is the driving test centre in Norwich?',
      a: 'Peachman Way, on Broadland Business Park on the eastern edge of the city.',
    },
  ],
  related: [
    'guides/driving-in-the-uk-on-a-foreign-licence',
    'guides/provisional-driving-licence',
    'guides/theory-test',
    'driving-lessons/norwich',
    'guides/driving-lesson-cost',
  ],
  sources: [
    g.govProvisional,
    g.govNonGb,
    g.govExchange,
    g.ueaParking,
    g.ueaVehicleRegs,
    g.govFindTheoryCentre,
    g.govTestCentres,
    g.dvsaCarData,
  ],
};

const foreignLicence: SeoPage = {
  slug: 'guides/driving-in-the-uk-on-a-foreign-licence',
  title: 'Driving in the UK on a Foreign Licence | Newdryve',
  description:
    'How long you can drive in Great Britain on a licence from another country, which licences can be exchanged without a test, and when you need a provisional licence and both tests.',
  h1: 'Driving in the UK on a foreign licence',
  kicker: 'International drivers',
  summary:
    'With a licence from outside the EU and EEA, you can usually drive small vehicles in Great Britain for 12 months after you become resident. After that you either exchange your licence or take the GB tests.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Most non-EU licences', value: '12 months from becoming resident', source: g.govNonGb },
    { label: 'Exchange fee', value: '£43, for licences from designated countries', source: g.govExchange },
    { label: 'EU and EEA licences', value: 'Valid until you are 70, if you became resident under 67', source: g.govNonGb },
    { label: 'Everyone else', value: 'Provisional licence, theory test and practical test', source: g.govNonGb },
  ],
  sections: [
    {
      heading: 'Licences from outside the EU',
      body: [
        'You can drive small vehicles, such as cars, for 12 months from becoming resident in Great Britain. Resident usually means living here for at least 185 days a year. Visitors can drive for 12 months from when they last entered.',
        'After 12 months you need a GB licence. How you get one depends on the country that issued your licence.',
      ],
    },
    {
      heading: 'Designated countries: exchange without a test',
      body: [
        'If your licence is from a designated country, you can exchange it for a GB licence without a test, for £43, within 5 years of becoming resident. It usually takes about 3 weeks.',
        'The designated countries are Andorra, Australia, Barbados, British Virgin Islands, Canada, Cayman Islands, Falkland Islands, Faroe Islands, Gibraltar, Hong Kong, Japan, Monaco, New Zealand, Republic of Korea, Republic of Moldova, Republic of North Macedonia, Singapore, South Africa, Switzerland, Taiwan, Ukraine, the United Arab Emirates and Zimbabwe.',
        'If you passed your test in an automatic, you can only exchange it for an automatic licence. Some countries, including Australia, Canada and New Zealand, need proof you passed a manual test to get a manual licence.',
      ],
    },
    {
      heading: 'Everywhere else: take the GB tests',
      body: [
        'If your licence is from any other country, you need a GB provisional licence and must pass the theory and practical tests. You can apply for the provisional licence once you have permission to live here for 185 days, and take the test once you have lived here for 185 days.',
        'You can keep driving on your own licence for the first 12 months while you learn for the GB tests.',
      ],
      items: [
        {
          title: 'Provisional licence',
          body: 'How to apply and what it costs.',
          href: '/guides/provisional-driving-licence',
        },
        {
          title: 'The theory test',
          body: 'Questions, pass marks and the Norwich centre.',
          href: '/guides/theory-test',
        },
        {
          title: 'The practical test',
          body: 'How the 35-minute test runs.',
          href: '/guides/what-happens-on-the-driving-test',
        },
      ],
    },
    {
      heading: 'EU and EEA licences',
      body: [
        'If you became resident before you turned 67, your EU or EEA licence is valid until you are 70. If you became resident at 67 or older, it is valid for 3 years. You can exchange it at any time without a test, but you do not have to.',
        'If your EU licence was itself exchanged from a licence issued outside the EU, you can only drive on it for 12 months.',
      ],
    },
  ],
  faqs: [
    {
      q: 'How long can I drive in the UK on a foreign licence?',
      a: 'With a licence from outside the EU and EEA, usually 12 months from becoming resident. Visitors can drive for 12 months from their last entry.',
    },
    {
      q: 'Can I exchange my foreign licence for a UK one?',
      a: 'Only if it is from a designated country, such as Australia, Canada, Japan, New Zealand or South Korea. The exchange costs £43, with no test, within 5 years of becoming resident.',
    },
    {
      q: 'Can I exchange a US or Indian driving licence?',
      a: 'No. The USA and India are not designated countries, so you need a provisional licence and must pass the theory and practical tests. You can drive on your own licence for the first 12 months.',
    },
    {
      q: 'Can I keep driving on my EU licence in the UK?',
      a: 'Yes. If you became resident before 67, it is valid until you are 70. You can exchange it without a test, but you do not have to.',
    },
  ],
  related: [
    'guides/learning-to-drive-as-a-student-in-norwich',
    'guides/provisional-driving-licence',
    'guides/theory-test',
    'guides/what-happens-on-the-driving-test',
  ],
  sources: [g.govNonGb, g.govExchange, g.govProvisional],
};

const newDriverRules: SeoPage = {
  slug: 'guides/new-driver-rules',
  title: 'New Driver Rules: Your First 2 Years After Passing | Newdryve',
  description:
    'The rules for new drivers in Great Britain: the 6-point limit in your first 2 years, P plates, Pass Plus, and the minimum learning period the government consulted on in 2026.',
  h1: 'New driver rules: your first 2 years after passing',
  kicker: 'After you pass',
  summary:
    'If you get 6 or more penalty points within 2 years of passing, your licence is revoked and you have to retake both tests. Here is what else applies, and what might change.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    { label: 'Points limit', value: '6 points within 2 years of passing', source: g.govNewDrivers },
    { label: 'Handheld phone', value: '6 points and a £200 fine: enough on its own', source: g.govPhones },
    { label: 'If you reach it', value: 'Licence revoked; reapply and retake both tests', source: g.govNewDrivers },
    { label: 'P plates', value: 'Optional', source: g.govPracticeFamily },
  ],
  sections: [
    {
      heading: 'The 6-point rule',
      body: [
        'For 2 years after you pass, your licence is revoked if you reach 6 or more penalty points. Points you got on your provisional licence count too, if they have not expired. You then have to apply for a new provisional licence and pass the theory and practical tests again.',
        'One offence can be enough: holding and using a phone while driving carries 6 points and a £200 fine, so a new driver loses their licence for it.',
      ],
    },
    {
      heading: 'P plates and Pass Plus',
      body: [
        'You can start driving as soon as you pass, before your full licence arrives, but you need insurance that lets you drive without supervision. Green P plates are optional, and you can keep them on for as long as you like.',
        'Pass Plus is an optional course of at least 6 hours with an approved driving instructor, covering driving in town, in all weathers, on rural roads, at night, on dual carriageways and on motorways. You might get a discount on your car insurance for doing it.',
      ],
    },
    {
      heading: 'What might change',
      body: [
        'The government’s Road Safety Strategy, published on 7 January 2026, committed to consult on a minimum learning period of 3 or 6 months for learner drivers, and on a lower drink-drive limit for new drivers. It also said the government was considering further measures for drivers after they pass.',
        'The minimum learning period consultation ran from 7 January to 11 May 2026. As of 13 December 2026 no outcome had been published, and nothing has changed for new drivers yet.',
      ],
      items: [
        {
          title: 'How many lessons',
          body: 'What the consultation said about how long learners take.',
          href: '/guides/how-many-lessons-to-pass',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'How many points can a new driver get?',
      a: 'If you reach 6 or more points within 2 years of passing, your licence is revoked and you have to retake both tests.',
    },
    {
      q: 'Do points on my provisional licence count?',
      a: 'Yes, if they have not expired. They carry over when you pass, and count towards the 6-point limit.',
    },
    {
      q: 'Do I have to use P plates?',
      a: 'No. P plates are optional.',
    },
    {
      q: 'Is there going to be a minimum learning period?',
      a: 'The government consulted on one in 2026, of 3 or 6 months, but by 13 December 2026 no decision had been published.',
    },
  ],
  related: ['guides/practising-with-family-and-friends', 'guides/how-many-lessons-to-pass', 'guides/what-happens-on-the-driving-test'],
  sources: [g.govNewDrivers, g.govPhones, g.govPassPlus, g.govRoadSafetyStrategy, g.govMinLearning, g.govPracticeFamily],
};

const peachmanRoutes: SeoPage = {
  slug: 'guides/peachman-way-test-routes',
  title: 'Norwich Peachman Way Test Routes: What to Practise | Newdryve',
  description:
    'Why there is no official list of Norwich Peachman Way driving test routes, why route lists online cannot be trusted, and which roads and skills to practise instead.',
  h1: 'Peachman Way test routes: what to practise instead',
  kicker: 'Norwich test guide',
  summary:
    'DVSA stopped publishing test routes in 2010, and independent driving can now run for most of the test. Instead of learning a route, practise the kinds of roads around the east of Norwich.',
  lastReviewed: REVIEWED,
  schemaKind: 'Article',
  quickFacts: [
    {
      label: 'Independent driving',
      value: '20 to 35 minutes, following the examiner’s sat nav or road signs',
      source: g.govWhatHappens,
    },
    { label: 'Pass rate', value: '61.7% at Peachman Way, April 2025 to March 2026', source: g.dvsaCarData },
    { label: 'Official route list', value: 'None: routes have not been published since 2010', source: g.dsaRoutes2010 },
    { label: 'Test centre', value: 'Peachman Way, Broadland Business Park, Norwich NR7 0WE' },
  ],
  sections: [
    {
      heading: 'Why there is no route list',
      body: [
        'The Driving Standards Agency, now DVSA, stopped publishing test routes in 2010, so that learners would prepare for real driving rather than a fixed set of roads. Since 24 November 2025, independent driving can run for the whole test, following the examiner’s sat nav, road signs or both.',
        'Route lists you find online for Norwich are unofficial and undated, so you cannot tell whether they are still used.',
      ],
    },
    {
      heading: 'What to practise around the east of Norwich',
      body: [
        'Peachman Way is on Broadland Business Park, on the eastern edge of Norwich by the A47. Lessons that prepare you for a test there should cover:',
      ],
      items: [
        {
          title: 'Multi-lane roundabouts',
          body: 'Lane choice, signals and observation on large roundabouts, including the three-lane roundabouts on the Broadland Northway (A1270), which a Norfolk instructor told Highways Magazine drivers find confusing.',
        },
        { title: 'Faster roads', body: 'Joining, leaving and keeping pace on dual carriageways and roads with higher speed limits.' },
        { title: 'Business-park and estate roads', body: 'Mini roundabouts, parked cars and pedestrians.' },
        {
          title: 'Junctions in traffic',
          body: 'Observation at junctions: the most common reason for failing the test in Great Britain.',
          href: '/guides/why-people-fail-the-driving-test',
        },
        { title: 'Following a sat nav', body: 'Driving to sat nav directions while still reading the signs and road markings.' },
        {
          title: 'All three manoeuvres',
          body: 'Parallel parking, bay parking and pulling up on the right, since any one can come up.',
          href: '/guides/what-happens-on-the-driving-test',
        },
      ],
    },
    {
      heading: 'Know the area, but do not memorise a route',
      body: [
        'It helps to drive around the area near the test centre in your last few lessons, so the roads feel familiar on the day. But learning one route can leave you unprepared if the test goes somewhere else. Aim to drive any road around the east of the city safely and without prompts.',
      ],
      items: [
        {
          title: 'Peachman Way',
          body: 'The address, pass rate, waiting times and which centres you can move to.',
          href: '/test-centres/norwich-peachman-way',
        },
      ],
    },
  ],
  faqs: [
    {
      q: 'Can I get the Peachman Way test routes?',
      a: 'No. DVSA has not published test routes since 2010. Lists you find online are unofficial and may be out of date.',
    },
    {
      q: 'Does the examiner use a sat nav on the Norwich test?',
      a: 'During independent driving you follow the examiner’s sat nav, road signs or both, for 20 to 35 minutes. You cannot use your own sat nav.',
    },
    {
      q: 'Should I practise near Peachman Way before my test?',
      a: 'Yes, it helps to know the area, but practise a wide range of roads rather than one route.',
    },
  ],
  related: [
    'test-centres/norwich-peachman-way',
    'guides/norwich-driving-test-pass-rate',
    'guides/what-happens-on-the-driving-test',
    'guides/why-people-fail-the-driving-test',
  ],
  sources: [g.dsaRoutes2010, g.govWhatHappens, g.dvsaTestChanges, g.highwaysNdr, g.govTopTen, g.dvsaCarData],
};

/** The test-centre pages, in the order the old seo-pages.ts list had them. */
export const NORWICH_TEST_CENTRES: readonly SeoPage[] = [peachmanWay, jupiterRoad];

/** Every guide in this file. */
export const LEARNER_GUIDES: readonly SeoPage[] = [
  howManyLessons,
  howToBook,
  waitingTimes,
  norwichPassRate,
  theoryTest,
  provisionalLicence,
  whatHappensOnTest,
  showMeTellMe,
  whyPeopleFail,
  testDayChecklist,
  practisingWithFamily,
  failedTest,
  studentsInNorwich,
  foreignLicence,
  newDriverRules,
  peachmanRoutes,
];

/** How /guides groups the guides. A guide in no group is listed under "more guides". */
export const GUIDE_GROUPS: readonly { id: string; title: string; intro: string; slugs: readonly string[] }[] = [
  {
    id: 'getting-started',
    title: 'getting started',
    intro: 'Your licence, lessons, what it costs and how to practise.',
    slugs: [
      'guides/provisional-driving-licence',
      'guides/driving-lesson-cost',
      'guides/how-many-lessons-to-pass',
      'guides/manual-vs-automatic',
      'guides/how-to-find-a-driving-instructor',
      'guides/practising-with-family-and-friends',
    ],
  },
  {
    id: 'tests',
    title: 'the theory and practical tests',
    intro: 'Booking, the 2026 rules, what happens on the day and what to do if you fail.',
    slugs: [
      'guides/theory-test',
      'guides/how-to-book-driving-test',
      'guides/driving-test-waiting-times',
      'guides/what-happens-on-the-driving-test',
      'guides/show-me-tell-me-questions',
      'guides/driving-test-day-checklist',
      'guides/why-people-fail-the-driving-test',
      'guides/failed-driving-test-what-next',
    ],
  },
  {
    id: 'norwich',
    title: 'testing in Norwich',
    intro: 'Peachman Way, its pass rate and the roads to practise.',
    slugs: [
      'test-centres/norwich-peachman-way',
      'guides/norwich-driving-test-pass-rate',
      'guides/peachman-way-test-routes',
      'test-centres',
    ],
  },
  {
    id: 'students',
    title: 'students, international and new drivers',
    intro: 'Learning at university, driving on a licence from home, and the rules after you pass.',
    slugs: [
      'guides/learning-to-drive-as-a-student-in-norwich',
      'guides/driving-in-the-uk-on-a-foreign-licence',
      'guides/new-driver-rules',
    ],
  },
];
