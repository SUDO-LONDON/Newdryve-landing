import { APP } from '../config/site';
import { GUIDE_SOURCES } from './guide-sources';
import { LEARNER_GUIDES, NORWICH_TEST_CENTRES } from './learner-guides';

export type SeoPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  kicker: string;
  summary: string;
  lastReviewed: string;
  updatedNote?: string;
  schemaKind: 'Article' | 'Service';
  /** A fact with a figure names its source; the template shows it under the value. */
  quickFacts: readonly { label: string; value: string; source?: { label: string; href: string } }[];
  sections: readonly {
    heading: string;
    body: readonly string[];
    items?: readonly { title: string; body: string; href?: string }[];
  }[];
  faqs: readonly { q: string; a: string }[];
  related: readonly string[];
  sources: readonly { label: string; href: string }[];
};

const getAppHref = APP.web.url;

const sources = {
  govBookTest: {
    label: 'GOV.UK: Book your practical driving test',
    href: 'https://www.gov.uk/book-driving-test',
  },
  govFees: {
    label: 'GOV.UK: Driving test costs',
    href: 'https://www.gov.uk/driving-test-cost',
  },
  govTheory: {
    label: 'GOV.UK: Theory test pass certificate number',
    href: 'https://www.gov.uk/find-theory-test-pass-number',
  },
  govAdi: {
    label: 'GOV.UK: Find driving schools, lessons and instructors',
    href: 'https://www.gov.uk/find-driving-schools-and-lessons',
  },
  govApprovedInstructor: {
    label: 'GOV.UK: Approved driving instructor register',
    href: 'https://www.gov.uk/driving-lessons-learning-to-drive/taking-driving-lessons',
  },
  govTestCentres: {
    label: 'GOV.UK: Find a driving test centre',
    href: 'https://www.gov.uk/find-driving-test-centre',
  },
  govWaitData: {
    label: 'GOV.UK: Car practical driving test waiting times',
    href: 'https://www.gov.uk/government/statistical-data-sets/car-practical-driving-test-waiting-times',
  },
  govLearning: {
    label: 'GOV.UK: Learning to drive',
    href: 'https://www.gov.uk/driving-lessons-learning-to-drive',
  },
  govLicenceCodes: {
    label: 'GOV.UK: Driving licence codes',
    href: 'https://www.gov.uk/driving-licence-codes',
  },
  racCost: {
    label: 'RAC: Cost of learning to drive',
    href: 'https://www.rac.co.uk/drive/advice/learning-to-drive/how-much-does-it-cost-to-learn-to-drive/',
  },
  dvsaReady: {
    label: 'Ready to Pass: How long it takes to learn',
    href: 'https://readytopass.campaign.gov.uk/driving-skills/how-long-it-takes-to-learn/',
  },
  wymondhamNorwich: {
    label: 'Rome2Rio: Wymondham to Norwich distance',
    href: 'https://www.rome2rio.com/s/Wymondham/Norwich',
  },
  derehamNorwich: {
    label: 'Rome2Rio: Dereham to Norwich distance',
    href: 'https://www.rome2rio.com/s/Dereham/Norwich',
  },
  attleboroughNorwich: {
    label: 'Rome2Rio: Attleborough to Norwich distance',
    href: 'https://www.rome2rio.com/s/Attleborough-Norfolk-England/Norwich',
  },
  dissNorwich: {
    label: 'Rome2Rio: Diss to Norwich distance',
    href: 'https://www.rome2rio.com/s/Diss/Norwich',
  },
  dissBury: {
    label: 'Rome2Rio: Diss to Bury St Edmunds distance',
    href: 'https://www.rome2rio.com/s/Diss/Bury-St-Edmunds',
  },
  norfolkA47: {
    label: 'Norfolk County Council: A47 development',
    href: 'https://www.norfolk.gov.uk/article/40000/A47-development',
  },
  wymondhamLocal: {
    label: 'Wymondham local geography',
    href: 'https://en.wikipedia.org/wiki/Wymondham',
  },
  attleboroughLocal: {
    label: 'Attleborough road context',
    href: 'https://en.wikipedia.org/wiki/Attleborough',
  },
  dissLocal: {
    label: 'Diss road context',
    href: 'https://en.wikivoyage.org/wiki/Diss',
  },
  dissApproaches: {
    label: 'Diss local approach descriptions',
    href: 'https://www.dissmethodistchurch.org.uk/find-us.htm',
  },
};

const basePages: readonly SeoPage[] = [
  {
    slug: 'driving-lessons/norwich',
    title: 'Driving Lessons in Norwich: See Who Is Free | Newdryve',
    description:
      'Driving lessons in Norwich, manual or automatic. See verified instructors, their prices and real free times, then request a lesson in the app. No learner fees.',
    h1: 'Driving lessons in Norwich',
    kicker: 'Norwich learner hub',
    summary:
      'See which verified Norwich instructors have free slots, request a lesson in the Newdryve app without ringing around, and plan for the local test centre.',
    lastReviewed: '19 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      {
        label: 'Nearby areas',
        value:
          'Thorpe St Andrew, Sprowston, Hellesdon, Costessey, Cringleford, Eaton, Taverham, Drayton and Old Catton',
      },
      { label: 'Local test centre', value: 'Peachman Way (Jupiter Road closed in October 2026)' },
      { label: 'Learner fee', value: 'Newdryve is free for learners' },
      { label: 'How to book', value: 'Request a free slot in the app on iPhone or Android' },
    ],
    sections: [
      {
        heading: 'What learning to drive in Norwich involves',
        body: [
          'Norwich learners usually need a mix of quiet residential practice, busier urban junctions, ring-road driving, roundabouts, dual-carriageway confidence, and independent driving practice before they are ready for a practical test.',
          'The right instructor is not just someone with a free slot. You want an ADI-qualified instructor who can explain progress clearly, fit lessons around your week, and prepare you for the test centre that makes practical sense for your area.',
        ],
        items: [
          {
            title: 'Peachman Way',
            body: 'Useful for many learners on the east, north-east, and Broadland side of Norwich, including Thorpe St Andrew, Sprowston, Heartsease, Dussindale, Rackheath, Postwick and Brundall.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Jupiter Road',
            body: 'The north Norwich centre in Hellesdon closed on 31 October 2026. Its lorry and bus tests moved to Peachman Way, so every Norwich test is now taken there.',
            href: '/test-centres/norwich-jupiter-road',
          },
          {
            title: 'Norfolk alternatives',
            body: 'King\'s Lynn, Lowestoft and Bury St Edmunds are the 3 centres a Norwich test can be moved to. Do not switch just to chase a date without asking your instructor.',
            href: '/test-centres',
          },
        ],
      },
      {
        heading: 'Surrounding areas learners often search from',
        body: [
          'Newdryve is Norwich-first, but learner demand around the city is naturally wider than the city centre. Nearby search and pickup areas include Thorpe St Andrew, Sprowston, Hellesdon, Costessey, Cringleford, Eaton, Taverham, Drayton, Old Catton, Bowthorpe, Rackheath, Brundall, Blofield, Wroxham and Wymondham.',
          'Coverage depends on real instructors opening real slots. These area names help learners understand the local footprint, but they are not a promise that every area has immediate availability today.',
        ],
        items: [
          {
            title: 'North and north-west Norwich',
            body: 'Hellesdon, Mile Cross, Old Catton, Drayton, Taverham, Horsford and Spixworth often look toward north Norwich routes and Peachman Way preparation.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'East and Broadland side',
            body: 'Thorpe St Andrew, Sprowston, Heartsease, Dussindale, Rackheath, Postwick, Brundall and Blofield often compare east Norwich routes and Peachman Way.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'South and west approaches',
            body: 'Costessey, Bowthorpe, Eaton, Cringleford, Wymondham, Long Stratton and nearby villages should choose by instructor pickup and realistic test-centre preparation.',
            href: '/test-centres',
          },
          {
            title: 'Thorpe St Andrew',
            body: 'Home of the Peachman Way test centre, with the A47 and the Broadland Northway close by.',
            href: '/driving-lessons/thorpe-st-andrew',
          },
          {
            title: 'Sprowston',
            body: 'North-east Norwich, next to Thorpe St Andrew and a short drive from the test centre.',
            href: '/driving-lessons/sprowston',
          },
          {
            title: 'Hellesdon',
            body: 'North-west Norwich, where learners now plan for a test across the city.',
            href: '/driving-lessons/hellesdon',
          },
          {
            title: 'Costessey',
            body: 'West Norwich, including Queen’s Hills and New Costessey, beside the A47.',
            href: '/driving-lessons/costessey',
          },
        ],
      },
      {
        heading: 'How Newdryve helps learners find an instructor',
        body: [
          'Newdryve is built around real instructor availability. Instead of sending messages and waiting for replies, learners can see instructors, lesson types, rates, specialisms, pickup areas, and open slots.',
          `Every Newdryve instructor profile is checked before it goes live. Learners do not pay Newdryve a booking fee or platform fee; you pay your instructor for lessons. The app is on the App Store and Google Play.`,
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'Our live list shows which Norwich instructors have free lessons in the next two weeks, with their prices and next free times.',
            href: '/driving-lessons/norwich/availability',
          },
          {
            title: 'Check fit before you book',
            body: 'Look for transmission type, lesson location, rate, availability, and whether the instructor knows the test centre you expect to use.',
            href: '/guides/how-to-find-a-driving-instructor',
          },
          {
            title: 'Plan your budget',
            body: 'Lesson prices vary by instructor and area. Our cost guide explains the moving parts without pretending there is one universal Norwich price.',
            href: '/guides/driving-lesson-cost',
          },
          {
            title: 'Track readiness',
            body: 'Use lessons to build the full skill set rather than counting hours alone. Hours matter, but quality and practice between lessons matter too.',
            href: '/guides/how-many-lessons-to-pass',
          },
        ],
      },
      {
        heading: 'A sensible Norwich learner route',
        body: [
          'Start with instructor fit and availability, then talk through which test centre suits your pickup area and regular driving routes. Once your instructor thinks you are nearing test standard, check official test availability and book only through GOV.UK.',
          'If slots are scarce, keep lessons moving. A booking date is useful only if you are genuinely ready by then; otherwise it can add pressure and cost.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Newdryve available for driving lessons in Norwich?',
        a: 'Newdryve is focused on Norwich first. The app is live on iPhone and Android, and coverage depends on verified instructors opening real lesson slots.',
      },
      {
        q: 'Which Norwich driving test centre should I choose?',
        a: 'Norwich car tests are taken at Peachman Way, on Broadland Business Park. The other Norwich centre, Jupiter Road, closed in October 2026.',
      },
      {
        q: 'Does Newdryve charge learner booking fees?',
        a: 'No. Newdryve is free for learners. You pay your instructor for lessons.',
      },
      {
        q: 'Can I book a driving lesson in Norwich without calling an instructor?',
        a: 'Yes. In the Newdryve app you choose an instructor, pick a day and time from their real availability and send a request. Your instructor accepts it in the app, and you see the confirmation there. There is nothing to ring or chase.',
      },
      {
        q: 'Can I book a driving lesson for tomorrow in Norwich?',
        a: 'If an instructor has a free slot tomorrow, yes. The app shows each instructor\'s open slots, so you can see straight away who can take you. Your instructor can accept a request up to 30 minutes before the lesson starts.',
      },
      {
        q: 'Is there an app for booking driving lessons in Norwich?',
        a: 'Yes. Newdryve is a free app on iPhone and Android for finding verified Norwich driving instructors, seeing their real availability and requesting lessons.',
      },
      {
        q: 'Can I choose manual or automatic lessons?',
        a: 'Yes. Each instructor profile shows whether they teach in a manual or an automatic car, so you can pick one that matches the licence you want.',
      },
    ],
    related: [
      'driving-lessons/norwich/automatic',
      'driving-lessons/wymondham',
      'driving-lessons/dereham',
      'driving-lessons/attleborough',
      'driving-lessons/diss',
      'test-centres',
      'test-centres/norwich-peachman-way',
      'guides/norwich-driving-test-pass-rate',
      'guides/driving-lesson-cost',
      'guides/how-to-find-a-driving-instructor',
    ],
    sources: [sources.govAdi, sources.govBookTest, sources.govTestCentres, sources.racCost],
  },
  {
    slug: 'driving-lessons/wymondham',
    title: 'Driving Lessons in Wymondham: Book in the Newdryve App',
    description:
      'Driving lessons in Wymondham, manual or automatic, with home pickup. See which instructors are free and request a time in the app. Free for learners.',
    h1: 'Driving lessons in Wymondham',
    kicker: 'Wymondham learner guide',
    summary:
      'Newdryve instructors pick up in Wymondham for manual and automatic lessons. See who is free and request a time in the app, then use this guide to plan local practice and your test.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Newdryve instructors pick up in Wymondham' },
      { label: 'Transmission', value: 'Manual and automatic' },
      { label: 'Likely test-centre area', value: 'Normally Norwich: Peachman Way for car tests' },
      {
        label: 'Nearby places',
        value:
          'Hethersett, Spooner Row, Wicklewood, Kimberley, Deopham, Hethel, Ashwellthorpe, Bunwell, Barford and Cringleford',
      },
    ],
    sections: [
      {
        heading: 'Wymondham and the Norwich test centres',
        body: [
          'Wymondham normally points toward Norwich for practical test planning. Norwich car tests are taken at Peachman Way, on the eastern side of the city; the Jupiter Road centre north of Norwich closed in October 2026. Wymondham is about 10 road miles from Norwich, so Norwich is usually more practical than King\'s Lynn, Lowestoft or Bury St Edmunds.',
          'From Wymondham you can approach Norwich via the A11 and the south or west ring, then travel across to Peachman Way. The exact journey depends on route and traffic, so confirm the car-test plan with your instructor rather than assuming one centre is always easiest.',
        ],
        items: [
          {
            title: 'Peachman Way',
            body: 'The usual Norwich centre for standard car tests, so it is normally the practical comparison from Wymondham even though it sits on the eastern side of the city.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Jupiter Road',
            body: 'Closed in October 2026. Every Norwich test is now taken at Peachman Way.',
            href: '/test-centres/norwich-jupiter-road',
          },
          {
            title: 'Choose with your instructor',
            body: 'Do not treat any centre as mandatory. Pick the one your instructor can prepare you for properly from your pickup point.',
            href: '/test-centres',
          },
        ],
      },
      {
        heading: 'Local Wymondham driving practice',
        body: [
          'A useful Wymondham lesson plan should include town-centre control around the Market Place, Damgate Street and older streets where pedestrians, parked cars and narrower visibility matter. It should also include quieter residential work and route planning out toward nearby villages.',
          'The A11 is the major local feature for many learners. Lessons may need to cover joining, leaving, changing lanes, acceleration, deceleration and judgement around interchanges, including the Tuttles Lane area and routes connecting the A11, B1135 and B1172.',
        ],
        items: [
          {
            title: 'Village and rural judgement',
            body: 'Spooner Row, Wicklewood, Kimberley, Deopham, Hethel, Ashwellthorpe and Bunwell give learners useful practice with speed changes, bends and meeting traffic.',
          },
          {
            title: 'Norwich approach',
            body: 'Purely local Wymondham practice is not enough for a Norwich test. Longer lessons should build confidence toward Hethersett, Thickthorn and busier city roads.',
          },
          {
            title: 'Old Norwich Road option',
            body: 'The B1172/old Norwich Road can help learners progress before relying heavily on faster A11 driving.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Wymondham',
        body: [
          'Newdryve instructors pick up in Wymondham for manual and automatic lessons. Each instructor sets their own area, so put in your pickup address and the app shows who can reach you, their price and their free times.',
          'In a village nearby, such as Hethersett, Spooner Row or Wicklewood? Check your own address in the app, because coverage stops at a different place for each instructor.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Are Newdryve instructors available in Wymondham?',
        a: 'Yes. Instructors on Newdryve pick up in Wymondham in manual and automatic cars. Free times change daily, and the app shows the latest.',
      },
      {
        q: 'Which test centre should Wymondham learners use?',
        a: 'Norwich is normally the nearest practical-test area, and Norwich car tests are taken at Peachman Way. Confirm the plan with your instructor.',
      },
      {
        q: 'Do instructors pick up from villages near Wymondham?',
        a: 'It depends on the instructor. Put your address into the app and it shows who can reach you.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'test-centres',
      'guides/norwich-driving-test-pass-rate',
      'test-centres/norwich-peachman-way',
      'guides/how-to-find-a-driving-instructor',
    ],
    sources: [sources.wymondhamNorwich, sources.wymondhamLocal, sources.govBookTest, sources.govTestCentres],
  },
  {
    slug: 'driving-lessons/dereham',
    title: 'Driving Lessons in Dereham: Book in the Newdryve App',
    description:
      'Automatic driving lessons in Dereham with home pickup. See which instructors are free, request a time in the app, and plan for the Norwich test centre.',
    h1: 'Driving lessons in Dereham',
    kicker: 'Dereham learner guide',
    summary:
      'Newdryve instructors pick up in Dereham for automatic lessons. See who is free and request a time in the app, then use this guide to plan local practice and your test.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Newdryve instructors pick up in Dereham' },
      { label: 'Transmission', value: 'Automatic. No manual instructor covers Dereham yet' },
      { label: 'Likely test-centre area', value: 'Normally Norwich, with a western King\'s Lynn boundary' },
      {
        label: 'Nearby places',
        value:
          'Toftwood, Scarning, Yaxham, Mattishall, North Tuddenham, Hockering, North Elmham, Swanton Morley, Beetley and Shipdham',
      },
    ],
    sections: [
      {
        heading: 'Dereham test-centre logic',
        body: [
          'Dereham normally feeds toward Norwich for practical test planning. Rome2Rio lists Dereham to Norwich at about 17.5 road miles, with a typical drive of about 29 minutes to the city. Norwich car tests are taken at Peachman Way, so that is normally the centre to plan around.',
          'King\'s Lynn is the main alternative to compare, especially as you move west. Scarning and Dereham itself normally point toward Norwich, while Wendling and Fransham start to approach the divide. Necton and Swaffham increasingly make King\'s Lynn worth checking.',
        ],
        items: [
          {
            title: 'Norwich first for many learners',
            body: 'Peachman Way is normally the Norwich car-test centre from Dereham, but the right answer still depends on pickup point, instructor coverage and traffic.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Western boundary',
            body: 'Learners west of Dereham should compare their precise postcode rather than assuming Norwich is always the best option.',
            href: '/test-centres',
          },
          {
            title: 'Ask before booking',
            body: 'A test slot is useful only if your instructor can prepare you for that centre and attend with a suitable car.',
            href: '/guides/how-to-book-driving-test',
          },
        ],
      },
      {
        heading: 'Local Dereham driving practice',
        body: [
          'The A47 is the major local training feature. Norfolk County Council describes it as the main east-west strategic route across Norfolk, connecting Norwich, Dereham, Swaffham and King\'s Lynn. For learners, that means faster-road judgement, junction planning and safe gaps matter early.',
          'Useful Dereham lessons can also cover town-centre traffic, crossings, buses, parked vehicles, retail-area roundabouts and transitions from built-up streets to rural lanes around Yaxham, Mattishall, North Elmham and Swanton Morley.',
        ],
        items: [
          {
            title: 'A47 and A1075 work',
            body: 'Practise joining, leaving, lane positioning and speed choices around the A47/A1075 and Dereham junctions.',
          },
          {
            title: 'Rural-road judgement',
            body: 'Yaxham, Mattishall, North Elmham, Swanton Morley, Shipdham and Garvestone are useful references for meeting traffic and safe passing places.',
          },
          {
            title: 'Norwich approach',
            body: 'Build experience toward Norwich later in training, because Dereham-only driving will not reproduce the test-centre roads.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Dereham',
        body: [
          'Newdryve instructors pick up in Dereham for automatic lessons. Each instructor sets their own area, so put in your pickup address and the app shows who can reach you, their price and their free times.',
          'No manual instructor on Newdryve covers Dereham yet. If you want manual lessons, check the app from time to time, because it shows new instructors as they join.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Are Newdryve instructors available in Dereham?',
        a: 'Yes, for automatic lessons. No manual instructor covers Dereham yet. Free times change daily, and the app shows the latest.',
      },
      {
        q: 'Should Dereham learners choose Norwich or King\'s Lynn?',
        a: 'Dereham itself normally points toward Norwich, and Peachman Way is the usual car-test centre. West-of-town learners should still compare King\'s Lynn as well.',
      },
      {
        q: 'Can I take manual lessons in Dereham?',
        a: 'Not through Newdryve yet. The instructors who cover Dereham teach in automatic cars, and passing in an automatic normally means you can only drive automatics.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'test-centres',
      'guides/norwich-driving-test-pass-rate',
      'guides/how-to-book-driving-test',
      'guides/driving-test-waiting-times',
    ],
    sources: [sources.derehamNorwich, sources.norfolkA47, sources.govBookTest, sources.govTestCentres],
  },
  {
    slug: 'driving-lessons/attleborough',
    title: 'Driving Lessons in Attleborough: Book in the Newdryve App',
    description:
      'Automatic driving lessons in Attleborough with home pickup. See which instructors are free, request a time in the app, and plan your Norwich driving test.',
    h1: 'Driving lessons in Attleborough',
    kicker: 'Attleborough learner guide',
    summary:
      'Newdryve instructors pick up in Attleborough for automatic lessons. See who is free and request a time in the app, then use this guide to plan local practice and your test.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Newdryve instructors pick up in Attleborough' },
      { label: 'Transmission', value: 'Automatic. No manual instructor covers Attleborough yet' },
      { label: 'Likely test-centre area', value: 'Normally Norwich, with Bury St Edmunds more relevant farther south-west' },
      {
        label: 'Nearby places',
        value:
          'Besthorpe, Old Buckenham, New Buckenham, Great Ellingham, Little Ellingham, Deopham, Spooner Row, Banham and Shropham',
      },
    ],
    sections: [
      {
        heading: 'Attleborough and the Norwich test centres',
        body: [
          'Attleborough normally points toward Norwich for practical test planning. Rome2Rio lists Attleborough to Norwich at about 16 road miles, with a typical drive of about 23 minutes to the city. The actual test-centre journey is longer because Peachman Way, the Norwich test centre, sits beyond the eastern approach.',
          'Bury St Edmunds becomes more relevant as you travel south-west toward Thetford, but Norwich remains the natural comparison from Attleborough itself. Traffic can change how the Peachman Way journey feels, so confirm the car-test plan with your instructor.',
        ],
        items: [
          {
            title: 'Norwich is usually the starting point',
            body: 'Confirm the right Norwich car-test centre with your instructor before booking a practical test.',
            href: '/test-centres',
          },
          {
            title: 'Peachman Way',
            body: 'The usual Norwich car-test centre, so it is normally the practical comparison from Attleborough. Factor in cross-city or ring-road travel.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Jupiter Road',
            body: 'Closed in October 2026. Norwich tests are now all taken at Peachman Way.',
            href: '/test-centres/norwich-jupiter-road',
          },
        ],
      },
      {
        heading: 'Local Attleborough driving practice',
        body: [
          'Attleborough offers a useful mix for learners: A11 slip roads, acceleration and deceleration, larger junctions, the B1077 through town, and older town-centre streets where pedestrians, parked cars and limited visibility matter.',
          'Attleborough\'s historic centre includes a one-way system, and a realistic lesson plan should also include Station Road, railway-crossing awareness, newer residential estates, and rural roads toward Old Buckenham, Banham, Great Ellingham and New Buckenham.',
        ],
        items: [
          {
            title: 'A11 confidence',
            body: 'Practise safe gaps, lane positioning, acceleration, deceleration and planning at the northern and southern approaches.',
          },
          {
            title: 'Town-centre judgement',
            body: 'Church Street, Queen\'s Square and nearby older streets help learners manage visibility, pedestrians and parked vehicles.',
          },
          {
            title: 'Norwich transition',
            body: 'Later lessons should build from Attleborough toward Wymondham, Thickthorn and Norwich traffic conditions.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Attleborough',
        body: [
          'Newdryve instructors pick up in Attleborough for automatic lessons. Each instructor sets their own area, so put in your pickup address and the app shows who can reach you, their price and their free times.',
          'No manual instructor on Newdryve covers Attleborough yet. If you want manual lessons, check the app from time to time, because it shows new instructors as they join.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Are Newdryve instructors available in Attleborough?',
        a: 'Yes, for automatic lessons. No manual instructor covers Attleborough yet. Free times change daily, and the app shows the latest.',
      },
      {
        q: 'Is Attleborough a Norwich test-centre town?',
        a: 'Normally yes for Attleborough itself, but Bury St Edmunds becomes more relevant farther south-west toward Thetford.',
      },
      {
        q: 'Do instructors pick up from villages near Attleborough?',
        a: 'It depends on the instructor. Put your address into the app and it shows who can reach you.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/wymondham',
      'test-centres',
      'guides/how-to-find-a-driving-instructor',
      'guides/driving-lesson-cost',
    ],
    sources: [sources.attleboroughNorwich, sources.attleboroughLocal, sources.govBookTest, sources.govTestCentres],
  },
  {
    slug: 'driving-lessons/diss',
    title: 'Driving Lessons in Diss | Norwich or Bury Guide | Newdryve',
    description:
      'Diss learner guide for driving lessons, Norwich vs Bury St Edmunds test-centre choices, A1066 and A140 practice, border villages, and Newdryve waitlist demand.',
    h1: 'Driving lessons in Diss',
    kicker: 'Diss learner guide',
    summary:
      'Diss needs careful test-centre planning because Norwich and Bury St Edmunds can be very similar by road. This page is a local learner guide and demand-registration page, not a claim of confirmed instructor coverage.',
    lastReviewed: '11 August 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'No Newdryve instructor coverage is currently confirmed' },
      { label: 'Transmission', value: 'Manual and automatic availability not yet recorded' },
      { label: 'Test-centre angle', value: 'Compare Norwich and Bury St Edmunds by postcode, route and traffic' },
      {
        label: 'Nearby places',
        value:
          'Roydon, Palgrave, Scole, Stuston, Burston, Bressingham, Shelfanger, Winfarthing, Dickleburgh, the Pulhams, Hoxne, Eye and Stradbroke',
      },
    ],
    sections: [
      {
        heading: 'Diss is a genuine boundary location',
        body: [
          'Diss should not be treated as a simple Norwich feeder town. Rome2Rio lists Diss to Norwich at about 22 road miles and around 33 minutes by car, while Diss to Bury St Edmunds is about 22.1 road miles and around 32 minutes. That makes postcode, route and traffic genuinely important.',
          'Learners in Diss commonly compare Norwich and Bury St Edmunds. The nearest or easiest option can vary by postcode, where your instructor teaches, test availability, and how the A140 or Bury approach is moving. For a Norwich car test, Peachman Way is normally the centre to plan around.',
        ],
        items: [
          {
            title: 'Norwich comparison',
            body: 'Norwich may work for some learners, but the main car-test centre (Peachman Way) sits east of the city rather than on the Diss side.',
            href: '/test-centres',
          },
          {
            title: 'Bury St Edmunds comparison',
            body: 'Bury can be as close or closer by road from parts of Diss, so it should be checked before committing practice to Norwich.',
          },
          {
            title: 'Ipswich edge cases',
            body: 'Learners south or south-east of Diss may also want to ask their instructor whether Ipswich should be considered.',
          },
        ],
      },
      {
        heading: 'Local Diss driving practice',
        body: [
          'Diss sits near the A140 and connects to it via the A1066. Local practice can include the A1066, access to the Scole bypass, roundabouts, traffic lights, pedestrian crossings, supermarket traffic and the B1077 route toward Attleborough.',
          'A realistic plan should also include town-centre roads with pedestrians, parked cars and constrained visibility, plus rural judgement around Roydon, Shelfanger, Winfarthing, Bressingham, Dickleburgh and the Pulhams. Local Diss lessons are useful, but later practice near the chosen test centre is essential.',
        ],
        items: [
          {
            title: 'A140 and A1066',
            body: 'Build faster-road judgement, roundabout planning and speed changes before using either Norwich or Bury test-centre routes.',
          },
          {
            title: 'Border-town reality',
            body: 'Roydon, Palgrave, Scole, Stuston, Hoxne, Eye and Stradbroke show why the Diss learner market crosses the Norfolk-Suffolk line.',
          },
          {
            title: 'Practise where you will test',
            body: 'Once a centre is chosen, build lessons around that centre. Diss-only driving will not reproduce Norwich or Bury St Edmunds conditions.',
          },
        ],
      },
      {
        heading: 'Newdryve coverage status',
        body: [
          'No Newdryve instructor coverage is currently confirmed in Diss. Transmission availability is unknown, and pickup must be individually agreed before lessons are offered.',
          'Newdryve is assessing demand for driving lessons in Diss and nearby Norfolk-Suffolk border villages. Join the waitlist with your postcode and manual or automatic preference. We will let you know when a verified instructor confirms coverage in your area.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Should Diss learners use Norwich or Bury St Edmunds?',
        a: 'Compare both. Diss is a boundary location, and the best centre can vary by postcode, traffic, instructor coverage and test availability.',
      },
      {
        q: 'Does Newdryve cover Diss yet?',
        a: 'No confirmed instructor coverage is recorded yet. The page is for local guidance and waitlist demand registration.',
      },
      {
        q: 'Can Suffolk-side villages use the Diss waitlist?',
        a: 'Yes. Diss functions as a Norfolk-Suffolk border town, so learners around Palgrave, Hoxne, Eye and Stradbroke can register demand with their postcode.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/attleborough',
      'test-centres',
      'guides/how-to-book-driving-test',
      'guides/driving-test-waiting-times',
    ],
    sources: [
      sources.dissNorwich,
      sources.dissBury,
      sources.dissLocal,
      sources.dissApproaches,
      sources.govBookTest,
      sources.govTestCentres,
    ],
  },
  {
    slug: 'driving-lessons/norwich/automatic',
    title: 'Automatic Driving Lessons in Norwich | Newdryve',
    description:
      'Automatic driving lessons in Norwich. See which automatic instructors are free this week and what they charge, then request a lesson in the app. No booking fee.',
    h1: 'Automatic driving lessons in Norwich',
    kicker: 'Norwich automatic lessons',
    summary:
      'Automatic instructors in Norwich take bookings on Newdryve. See who is free and what they charge, request a time in the app, and check what an automatic licence lets you drive.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: automatic instructors in Norwich take bookings on Newdryve' },
      {
        label: 'Price when last reviewed',
        value: 'From £40 an hour in a 10-hour block, or £45 to £50 an hour for single lessons',
        source: { label: 'Newdryve: Norwich instructors free this week', href: '/driving-lessons/norwich/availability' },
      },
      { label: 'Licence you get', value: 'Automatic only (code 78). You cannot drive a manual car on it' },
      { label: 'Test centre', value: 'Peachman Way, the same centre as manual tests' },
    ],
    sections: [
      {
        heading: 'Who teaches automatic in Norwich on Newdryve',
        body: [
          'Chilled Driving, a Norwich driving school, takes automatic bookings on Newdryve. When this page was last reviewed, two of its instructors taught in automatic cars and both had free lessons within the next fortnight.',
          'Free times and prices change every day, so this page does not list them. The live list shows each instructor, their gearbox, their price and their next free lessons.',
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'The live Norwich list marks every instructor as manual or automatic, with their price and next free start times.',
            href: '/driving-lessons/norwich/availability',
          },
          {
            title: 'Request a lesson in the app',
            body: 'Pick a time from the instructor’s real diary and set your pickup point. Learners pay no booking fee, and you are not charged when you send a request.',
          },
        ],
      },
      {
        heading: 'What automatic lessons cost in Norwich',
        body: [
          'On Newdryve, automatic lessons in Norwich were £45 to £50 an hour for single lessons when this page was last reviewed, and from £40 an hour when booked as a 10-hour block. Automatic lessons often cost a little more than manual ones because automatic cars cost more to buy and run.',
          'Many learners need fewer hours in an automatic, because there is no clutch control or gear changing to learn. That can cancel out the higher hourly price. Your instructor can tell you after a first lesson how many hours you are likely to need.',
        ],
        items: [
          {
            title: 'Work out your own total',
            body: 'The lesson cost guide adds up lessons, the licence and both tests, and lets you set the hours and the hourly price.',
            href: '/guides/driving-lesson-cost',
          },
        ],
      },
      {
        heading: 'What an automatic licence lets you drive',
        body: [
          'If you pass your test in an automatic car, your licence only covers automatic cars. It carries code 78, and you would need to pass another practical test in a manual car to drive one.',
          'Electric cars have no clutch or gears, so an automatic licence covers them. If you expect to drive only automatics or electric cars, an automatic licence is enough. If you may need to drive a manual van for work or share a manual family car, learn in a manual.',
        ],
        items: [
          {
            title: 'Manual or automatic?',
            body: 'A plain comparison of the two, including cost, how long each takes and what each licence allows.',
            href: '/guides/manual-vs-automatic',
          },
        ],
      },
      {
        heading: 'Taking the test in an automatic',
        body: [
          'The practical test is the same length and follows the same routes in an automatic. Norwich car tests are taken at Peachman Way. You take the test in the car you learned in, so book it with your instructor to make sure the car is free on the day.',
        ],
        items: [
          {
            title: 'Peachman Way test centre',
            body: 'Where it is, what the roads around it are like, and how learners get on there.',
            href: '/test-centres/norwich-peachman-way',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I book automatic driving lessons in Norwich on Newdryve?',
        a: 'Yes. Chilled Driving takes automatic bookings in Norwich on Newdryve. The app and the live Norwich list show which automatic instructors have free lessons.',
      },
      {
        q: 'How much are automatic driving lessons in Norwich?',
        a: 'On Newdryve they were £45 to £50 an hour for single lessons when this page was last reviewed, and from £40 an hour in a 10-hour block. The live list has today’s prices.',
      },
      {
        q: 'Can I drive a manual car if I pass in an automatic?',
        a: 'No. An automatic pass gives you a licence with code 78, which covers automatic cars only. You would need to pass another test in a manual car.',
      },
      {
        q: 'Is the driving test easier in an automatic?',
        a: 'The test is marked the same way. Many learners find the car simpler to control because there is no clutch or gear lever, which leaves more attention for the road.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'guides/manual-vs-automatic',
      'guides/driving-lesson-cost',
      'test-centres/norwich-peachman-way',
      'guides/how-many-lessons-to-pass',
    ],
    sources: [sources.govLicenceCodes, sources.govBookTest, sources.govTestCentres],
  },
  {
    slug: 'driving-lessons/thorpe-st-andrew',
    title: 'Driving Lessons in Thorpe St Andrew | Newdryve',
    description:
      'Driving lessons in Thorpe St Andrew, a few minutes from the Peachman Way test centre. See which Norwich instructors are free and request a time in the app.',
    h1: 'Driving lessons in Thorpe St Andrew',
    kicker: 'Thorpe St Andrew learner guide',
    summary:
      'Thorpe St Andrew is on the east side of Norwich, where the city’s test centre is. See which Norwich instructors on Newdryve are free, and use this guide to plan local practice.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Thorpe St Andrew is inside the Norwich area instructors on Newdryve cover' },
      { label: 'Transmission', value: 'Manual and automatic' },
      { label: 'Test centre', value: 'Peachman Way, on Broadland Business Park in Thorpe St Andrew' },
      { label: 'Nearby places', value: 'Dussindale, Heartsease, Thorpe End, Postwick, Sprowston and Brundall' },
    ],
    sections: [
      {
        heading: 'Learning on the same roads as the test',
        body: [
          'Norwich car tests are taken at Peachman Way, on Broadland Business Park, which is in Thorpe St Andrew. Learners who live here practise on the roads around the test centre from their first lessons, without a drive across the city to reach them.',
          'That is a real advantage, but it is not a shortcut. Examiners use a range of routes, so lessons still need to reach the ring road, faster roads and parts of the city you know less well.',
        ],
        items: [
          {
            title: 'Peachman Way test centre',
            body: 'Where the centre is, what the roads around it are like, and how learners get on there.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Peachman Way test routes',
            body: 'The kinds of road and junction that tests from Peachman Way tend to include.',
            href: '/guides/peachman-way-test-routes',
          },
        ],
      },
      {
        heading: 'Local Thorpe St Andrew driving practice',
        body: [
          'Yarmouth Road runs through the middle of Thorpe St Andrew beside the river, with parked cars, bus stops, crossings and side roads that test observation at low speed. The residential streets off Thunder Lane and Pound Lane, and the Dussindale estate, are useful for early lessons and for manoeuvres.',
          'Broadland Business Park and the Postwick junction add larger roundabouts and lane choices, and the A47 and the Broadland Northway are close by for dual carriageway practice once you are ready.',
        ],
        items: [
          {
            title: 'Roundabouts at every size',
            body: 'From mini roundabouts on residential roads to the multi-lane junctions around the business park and Postwick.',
          },
          {
            title: 'Faster roads nearby',
            body: 'The A47 and the Broadland Northway give practice at joining, leaving and keeping pace on dual carriageways.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Thorpe St Andrew',
        body: [
          'Instructors on Newdryve list Norwich as their area, and Thorpe St Andrew is part of it. Each instructor sets how far they travel, so put your pickup address into the app and it shows who can reach you, their price and their free times.',
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'The live Norwich list shows each instructor, their gearbox, their price and their next free lessons.',
            href: '/driving-lessons/norwich/availability',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I book driving lessons in Thorpe St Andrew on Newdryve?',
        a: 'Yes. Thorpe St Andrew is inside the Norwich area instructors on Newdryve cover. Put your address into the app to see who can pick you up and when they are free.',
      },
      {
        q: 'Which test centre do Thorpe St Andrew learners use?',
        a: 'Peachman Way. It is on Broadland Business Park in Thorpe St Andrew, and it is where every Norwich car test is taken.',
      },
      {
        q: 'Does living near the test centre make the test easier?',
        a: 'It helps you get used to the nearby roads, but test routes vary and cover more of the city. You still need lessons on the ring road and on faster roads.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/sprowston',
      'test-centres/norwich-peachman-way',
      'guides/peachman-way-test-routes',
      'driving-lessons/norwich/automatic',
    ],
    sources: [sources.govTestCentres, sources.govBookTest, sources.govAdi],
  },
  {
    slug: 'driving-lessons/sprowston',
    title: 'Driving Lessons in Sprowston, Norwich | Newdryve',
    description:
      'Driving lessons in Sprowston, north-east Norwich. See which instructors are free this week and what they charge, then request a time in the Newdryve app.',
    h1: 'Driving lessons in Sprowston',
    kicker: 'Sprowston learner guide',
    summary:
      'Sprowston is on the north-east side of Norwich, a short drive from the Peachman Way test centre. See which Norwich instructors on Newdryve are free, and use this guide to plan local practice.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Sprowston is inside the Norwich area instructors on Newdryve cover' },
      { label: 'Transmission', value: 'Manual and automatic' },
      { label: 'Test centre', value: 'Peachman Way, in neighbouring Thorpe St Andrew' },
      { label: 'Nearby places', value: 'Old Catton, Rackheath, Thorpe St Andrew, Heartsease, Spixworth and Catton Grove' },
    ],
    sections: [
      {
        heading: 'Sprowston and the Norwich test centre',
        body: [
          'Norwich car tests are taken at Peachman Way in Thorpe St Andrew, which borders Sprowston. Lessons that start in Sprowston can reach the roads around the test centre quickly, so you can practise there often without losing lesson time to travel.',
        ],
        items: [
          {
            title: 'Peachman Way test centre',
            body: 'Where the centre is, what the roads around it are like, and how learners get on there.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Norwich pass rate',
            body: 'How learners do at the Norwich centre, with the official figures.',
            href: '/guides/norwich-driving-test-pass-rate',
          },
        ],
      },
      {
        heading: 'Local Sprowston driving practice',
        body: [
          'Wroxham Road and North Walsham Road are the main routes through Sprowston, with steady traffic, bus stops and frequent side roads. The newer estates off Blue Boar Lane and Salhouse Road are quieter and suit early lessons, junction work and manoeuvres.',
          'The outer ring road at Mousehold Lane gives practice at busy roundabouts and lane discipline, and the Broadland Northway is close for dual carriageway driving once you are ready for higher speeds.',
        ],
        items: [
          {
            title: 'Quiet estates first',
            body: 'Residential roads with little traffic are where most learners get comfortable with moving off, stopping and turning.',
          },
          {
            title: 'Ring road next',
            body: 'Mousehold Lane and the ring road roundabouts build the lane choice and timing that test routes ask for.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Sprowston',
        body: [
          'Instructors on Newdryve list Norwich as their area, and Sprowston is part of it. Each instructor sets how far they travel, so put your pickup address into the app and it shows who can reach you, their price and their free times.',
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'The live Norwich list shows each instructor, their gearbox, their price and their next free lessons.',
            href: '/driving-lessons/norwich/availability',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I book driving lessons in Sprowston on Newdryve?',
        a: 'Yes. Sprowston is inside the Norwich area instructors on Newdryve cover. Put your address into the app to see who can pick you up and when they are free.',
      },
      {
        q: 'Which test centre do Sprowston learners use?',
        a: 'Peachman Way in Thorpe St Andrew, which is next to Sprowston. Every Norwich car test is taken there.',
      },
      {
        q: 'Can I get automatic lessons in Sprowston?',
        a: 'Automatic instructors in Norwich take bookings on Newdryve. The app shows which of them can pick up from your address.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/thorpe-st-andrew',
      'test-centres/norwich-peachman-way',
      'guides/norwich-driving-test-pass-rate',
      'driving-lessons/norwich/automatic',
    ],
    sources: [sources.govTestCentres, sources.govBookTest, sources.govAdi],
  },
  {
    slug: 'driving-lessons/hellesdon',
    title: 'Driving Lessons in Hellesdon, Norwich | Newdryve',
    description:
      'Driving lessons in Hellesdon, north-west Norwich. See which instructors are free and what they charge, and plan for a test at Peachman Way across the city.',
    h1: 'Driving lessons in Hellesdon',
    kicker: 'Hellesdon learner guide',
    summary:
      'Hellesdon is on the north-west side of Norwich. See which Norwich instructors on Newdryve are free, and plan for a test at Peachman Way now that the nearby Jupiter Road centre has closed.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Hellesdon is inside the Norwich area instructors on Newdryve cover' },
      { label: 'Transmission', value: 'Manual and automatic' },
      { label: 'Test centre', value: 'Peachman Way, on the east side of Norwich' },
      { label: 'Nearby places', value: 'Drayton, Taverham, Mile Cross, Old Catton, Horsford and New Costessey' },
    ],
    sections: [
      {
        heading: 'Hellesdon after the Jupiter Road closure',
        body: [
          'Hellesdon learners used to have a test centre close by at Jupiter Road. It has closed, and every Norwich car test is now taken at Peachman Way on the east side of the city.',
          'That changes how lessons should be planned. Local practice in Hellesdon is still the right place to start, but as the test gets closer you need longer lessons that cross the city to the roads around Peachman Way. Ask your instructor for 90-minute or 2-hour lessons at that stage, so the travel does not use up the session.',
        ],
        items: [
          {
            title: 'Peachman Way test centre',
            body: 'Where the centre is, what the roads around it are like, and how learners get on there.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'Jupiter Road',
            body: 'What happened to the Jupiter Road centre and what it means for learners north of the city.',
            href: '/test-centres/norwich-jupiter-road',
          },
        ],
      },
      {
        heading: 'Local Hellesdon driving practice',
        body: [
          'Reepham Road and Middletons Lane carry steady local traffic past schools and shops, which is good practice for hazards and speed changes. The residential roads between them are quiet enough for early lessons and manoeuvres.',
          'Drayton High Road and Cromer Road are busier, faster routes into the city, and the Boundary junction on the outer ring road is one of the more demanding junctions in Norwich for lane choice. The Broadland Northway is close for dual carriageway practice.',
        ],
        items: [
          {
            title: 'Busy junctions',
            body: 'The Boundary junction and the ring road roundabouts teach lane choice and reading signals under pressure.',
          },
          {
            title: 'Across the city',
            body: 'The ring road or the Broadland Northway both lead toward Peachman Way, and each is worth driving before test day.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Hellesdon',
        body: [
          'Instructors on Newdryve list Norwich as their area, and Hellesdon is part of it. Each instructor sets how far they travel, so put your pickup address into the app and it shows who can reach you, their price and their free times.',
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'The live Norwich list shows each instructor, their gearbox, their price and their next free lessons.',
            href: '/driving-lessons/norwich/availability',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I book driving lessons in Hellesdon on Newdryve?',
        a: 'Yes. Hellesdon is inside the Norwich area instructors on Newdryve cover. Put your address into the app to see who can pick you up and when they are free.',
      },
      {
        q: 'Which test centre do Hellesdon learners use now?',
        a: 'Peachman Way, on the east side of Norwich. The Jupiter Road centre near Hellesdon has closed.',
      },
      {
        q: 'How should I prepare for a test across the city?',
        a: 'Book some longer lessons before the test, so you have time to drive to Peachman Way, practise on the roads around it and get back.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/costessey',
      'test-centres/norwich-peachman-way',
      'test-centres/norwich-jupiter-road',
      'driving-lessons/norwich/automatic',
    ],
    sources: [sources.govTestCentres, sources.govBookTest, sources.govAdi],
  },
  {
    slug: 'driving-lessons/costessey',
    title: 'Driving Lessons in Costessey, Norwich | Newdryve',
    description:
      'Driving lessons in Costessey, Queen’s Hills and New Costessey. See which Norwich instructors are free and what they charge, then request a time in the app.',
    h1: 'Driving lessons in Costessey',
    kicker: 'Costessey learner guide',
    summary:
      'Costessey is on the west side of Norwich, next to the A47. See which Norwich instructors on Newdryve are free, and use this guide to plan local practice and the trip to the test centre.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Service',
    quickFacts: [
      { label: 'Coverage status', value: 'Yes: Costessey is inside the Norwich area instructors on Newdryve cover' },
      { label: 'Transmission', value: 'Manual and automatic' },
      { label: 'Test centre', value: 'Peachman Way, on the east side of Norwich' },
      { label: 'Nearby places', value: 'Queen’s Hills, New Costessey, Bowthorpe, Easton, Taverham and Drayton' },
    ],
    sections: [
      {
        heading: 'Costessey and the Norwich test centre',
        body: [
          'Norwich car tests are taken at Peachman Way, on the opposite side of the city from Costessey. The A47 southern bypass links the two, so the drive is straightforward, but it takes a good part of an hour-long lesson there and back.',
          'Start with local practice, then ask your instructor for 90-minute or 2-hour lessons as the test gets closer, so you have time to practise on the roads around the centre.',
        ],
        items: [
          {
            title: 'Peachman Way test centre',
            body: 'Where the centre is, what the roads around it are like, and how learners get on there.',
            href: '/test-centres/norwich-peachman-way',
          },
          {
            title: 'How many lessons you need',
            body: 'What the official figures say about hours with an instructor and private practice.',
            href: '/guides/how-many-lessons-to-pass',
          },
        ],
      },
      {
        heading: 'Local Costessey driving practice',
        body: [
          'Costessey gives learners three different kinds of road close together. Old Costessey has a narrow village street where meeting traffic and judging gaps matter. Queen’s Hills and New Costessey have quiet residential roads for early lessons and manoeuvres. Dereham Road is a busy main route into the city with bus lanes and frequent junctions.',
          'The Longwater interchange connects to the A47, which is useful for dual carriageway practice and for the retail park roundabouts, where lane choice and other drivers’ signals take attention.',
        ],
        items: [
          {
            title: 'Narrow roads',
            body: 'The old village street teaches positioning, patience and when to give way to oncoming traffic.',
          },
          {
            title: 'The A47',
            body: 'Joining and leaving at Longwater builds the dual carriageway skills that the drive to the test centre also needs.',
          },
        ],
      },
      {
        heading: 'Booking a lesson in Costessey',
        body: [
          'Instructors on Newdryve list Norwich as their area, and Costessey is part of it. Each instructor sets how far they travel, so put your pickup address into the app and it shows who can reach you, their price and their free times.',
        ],
        items: [
          {
            title: 'See who is free this week',
            body: 'The live Norwich list shows each instructor, their gearbox, their price and their next free lessons.',
            href: '/driving-lessons/norwich/availability',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I book driving lessons in Costessey on Newdryve?',
        a: 'Yes. Costessey is inside the Norwich area instructors on Newdryve cover. Put your address into the app to see who can pick you up and when they are free.',
      },
      {
        q: 'Do instructors pick up from Queen’s Hills?',
        a: 'It depends on the instructor, because each one sets how far they travel. Put your address into the app and it shows who can reach you.',
      },
      {
        q: 'Which test centre do Costessey learners use?',
        a: 'Peachman Way, on the east side of Norwich. It is where every Norwich car test is taken.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/hellesdon',
      'test-centres/norwich-peachman-way',
      'guides/how-many-lessons-to-pass',
      'driving-lessons/norwich/automatic',
    ],
    sources: [sources.govTestCentres, sources.govBookTest, sources.govAdi],
  },
  {
    slug: 'test-centres',
    title: 'Driving Test Centres near Norwich | Newdryve Guide',
    description:
      'Compare driving test centres near Norwich and Norfolk areas including Wymondham, Dereham, Attleborough, Diss, Aylsham, North Walsham and Great Yarmouth.',
    h1: 'Driving test centres near Norwich',
    kicker: 'Norfolk test-centre hub',
    summary:
      'Norwich has one car test centre, Peachman Way. A booked test can move to three more: Lowestoft, Bury St Edmunds or King’s Lynn.',
    lastReviewed: '13 December 2026',
    updatedNote:
      'Waiting times change frequently. Check the official booking service before making a decision.',
    schemaKind: 'Article',
    quickFacts: [
      { label: 'Norwich car-test centre', value: 'Peachman Way (Jupiter Road closed in October 2026)' },
      {
        label: 'Nearby alternatives',
        value: 'Lowestoft, Bury St Edmunds and King\'s Lynn, the 3 centres a Norwich test can move to',
        source: GUIDE_SOURCES.govTestCentreMoves,
      },
      {
        label: 'Norfolk areas',
        value:
          'Wymondham, Dereham, Attleborough, Diss, Aylsham, North Walsham, Great Yarmouth and Thetford',
      },
      { label: 'Booking source', value: 'GOV.UK practical test booking service' },
      { label: 'Decision rule', value: 'Pick the centre your instructor can prepare you for properly' },
    ],
    // This page has its own layout, pages/test-centres.astro, and its words live
    // there. It is not built by the shared template, so it has no sections.
    sections: [],
    faqs: [
      {
        q: 'Can I book any driving test centre?',
        a: 'When you first book, yes: any centre with a slot, if you can get there with a suitable car. After that, you can only move the test to one of the 3 centres nearest to where it is booked, or back to the centre you first booked.',
      },
      {
        q: 'Are Norwich test-centre waiting times shown here live?',
        a: 'No. This page links to GOV.UK and explains the decision process. Check the official booking service for live availability before booking.',
      },
      {
        q: 'Should I switch from Norwich to King\'s Lynn, Lowestoft, or Bury St Edmunds?',
        a: 'Only if your instructor agrees that the travel, road types, and preparation plan make sense. A faster slot is not worth much if it lowers your chance of passing.',
      },
      {
        q: 'Is Jupiter Road still open?',
        a: 'No. Jupiter Road closed on 31 October 2026. Norwich car tests are taken at Peachman Way, and lorry and bus tests moved there from 2 November 2026.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'driving-lessons/wymondham',
      'driving-lessons/dereham',
      'driving-lessons/attleborough',
      'driving-lessons/diss',
      'test-centres/norwich-peachman-way',
      'guides/norwich-driving-test-pass-rate',
      'guides/how-to-book-driving-test',
      'guides/driving-test-waiting-times',
    ],
    sources: [
      sources.govTestCentres,
      sources.govBookTest,
      sources.govWaitData,
      GUIDE_SOURCES.govTestCentreMoves,
      GUIDE_SOURCES.govBookingRules2026,
    ],
  },
  {
    slug: 'guides/driving-lesson-cost',
    title: 'Driving Lesson Prices 2026: UK and Norwich Costs',
    description:
      'Driving lessons cost roughly £35 to £50 an hour in the UK. See what Norwich instructors charge, the test and licence fees on top, and work out your own bill.',
    h1: 'How much do driving lessons cost?',
    kicker: 'Learner cost guide',
    summary:
      'What a lesson costs by the hour, the three official fees on top, and what Newdryve adds: nothing.',
    lastReviewed: '24 December 2026',
    schemaKind: 'Article',
    quickFacts: [
      // RAC, 24 December 2026: "roughly \u00a335-\u00a350 per hour", and London "can exceed \u00a350 an hour".
      { label: 'Common hourly range', value: 'Roughly \u00a335 to \u00a350 per hour, and it can be more in London' },
      { label: 'Official practical test fee', value: '\u00a362 weekday, \u00a375 evening/weekend/bank holiday' },
      { label: 'Theory test fee', value: '\u00a323 for a car theory test' },
      { label: 'Newdryve learner fee', value: '\u00a30 platform fee' },
    ],
    // This page has its own layout, pages/guides/driving-lesson-cost.astro, and
    // its words live there. It is not built by the shared template, so it has no
    // sections. lib/cost-figures.ts reads the prices out of the quick facts above.
    sections: [],
    faqs: [
      {
        // Read from the live app on the date in the answer; re-check it when the page is next reviewed.
        q: 'How much are driving lessons in Norwich?',
        a: 'On 24 December 2026, Norwich instructors on Newdryve charged between £39 and £54 an hour. The price depends on the instructor, the car and the lesson length. Our live list of who is free in Norwich shows each instructor\'s current price.',
      },
      {
        q: 'Is the cheapest driving instructor always best?',
        a: 'No. A lower hourly rate can cost more overall if lessons are poorly structured. Compare rate, reliability, teaching style, and progress tracking.',
      },
      {
        q: 'Are practical test fees included in lesson prices?',
        a: 'Usually not. Practical and theory test fees are official DVSA fees paid through GOV.UK, separate from instructor lesson fees.',
      },
      {
        q: 'Does Newdryve add a learner booking fee?',
        a: 'No. Newdryve is free for learners.',
      },
    ],
    related: [
      'guides/how-many-lessons-to-pass',
      'guides/provisional-driving-licence',
      'guides/theory-test',
      'guides/manual-vs-automatic',
      'driving-lessons/norwich',
    ],
    sources: [sources.racCost, sources.govFees, GUIDE_SOURCES.govLicenceFees, GUIDE_SOURCES.govMinLearning],
  },
  {
    slug: 'guides/manual-vs-automatic',
    title: 'Manual vs Automatic Driving Lessons | Newdryve',
    description:
      'Compare manual and automatic driving lessons, licence implications, cost, availability, and how to choose the right transmission for your learning style.',
    h1: 'Manual vs automatic: which should you learn in?',
    kicker: 'Transmission guide',
    summary:
      'Manual and automatic lessons can both be the right choice. The key difference is licence flexibility: passing in an automatic normally restricts you to automatic vehicles.',
    lastReviewed: '11 August 2026',
    schemaKind: 'Article',
    quickFacts: [
      { label: 'Manual pass', value: 'Lets you drive manual and automatic category B cars' },
      { label: 'Automatic pass', value: 'Usually restricts you to automatic category B cars' },
      { label: 'Licence code', value: 'Code 78 indicates restricted to automatic transmission' },
      { label: 'Best choice', value: 'Depends on confidence, budget, car plans, and instructor availability' },
    ],
    sections: [
      {
        heading: 'The licence difference',
        body: [
          'If you pass a manual category B car test, you can drive both manual and automatic cars in that category. If you pass in an automatic, your licence is normally restricted to automatic cars.',
          'That restriction matters if you expect to drive work vehicles, shared family cars, older cars, or hire cars where manual may still be common.',
        ],
      },
      {
        heading: 'Learning difference',
        body: [
          'Manual lessons include clutch control and gear selection, which can take time. Automatic lessons remove that mechanical workload, so some learners can focus sooner on road judgement.',
          'Automatic is not easier in every way. You still need observation, anticipation, speed control, positioning, hazard response, and safe independent driving.',
        ],
        items: [
          {
            title: 'Choose manual if',
            body: 'You want maximum licence flexibility, expect to use manual cars, or have good local manual instructor availability.',
          },
          {
            title: 'Choose automatic if',
            body: 'You expect to drive automatics, find clutch work a major barrier, or can access a reliable automatic instructor.',
          },
          {
            title: 'Check the local market',
            body: 'Automatic instructors can be scarcer or more expensive in some areas. Compare real availability before deciding.',
            href: '/driving-lessons/norwich',
          },
        ],
      },
      {
        heading: 'Cost and availability',
        body: [
          'The cheaper option is not always obvious. Manual may have a lower hourly rate or wider instructor choice, while automatic may reduce the number of lessons for some learners. Your total cost depends on progress, not only hourly price.',
          'Newdryve lets learners compare manual and automatic instructor profiles where coverage exists, so you can see the real rate and availability before booking.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I switch from manual to automatic?',
        a: 'Yes. Many learners switch if manual control is slowing progress or causing stress. Discuss timing with your instructor.',
      },
      {
        q: 'Can I drive a manual if I pass in an automatic?',
        a: 'No, not normally. An automatic pass usually restricts you to automatic vehicles unless you later pass a manual test.',
      },
      {
        q: 'Are automatic lessons more expensive?',
        a: 'They can be in some areas, especially where automatic instructors are scarce, but local instructor rates vary.',
      },
    ],
    related: [
      'guides/driving-lesson-cost',
      'guides/how-many-lessons-to-pass',
      'guides/how-to-find-a-driving-instructor',
      'driving-lessons/norwich',
    ],
    sources: [sources.govLearning, sources.govLicenceCodes, sources.racCost],
  },
  {
    slug: 'guides/how-to-find-a-driving-instructor',
    title: 'How to Find a Good Driving Instructor | Newdryve',
    description:
      'A practical checklist for choosing a driving instructor: DVSA registration, availability, reviews, teaching fit, red flags, and how Newdryve helps.',
    h1: 'How to find a good driving instructor',
    kicker: 'Instructor choice guide',
    summary:
      'A good instructor is qualified, clear, reliable, and available enough to build momentum. This guide gives learners a practical checklist before booking.',
    lastReviewed: '11 August 2026',
    schemaKind: 'Article',
    quickFacts: [
      { label: 'Qualification', value: 'Look for ADI-qualified instruction' },
      { label: 'Checks', value: 'Confirm current registration through DVSA' },
      { label: 'Availability', value: 'Real slots matter more than vague promises' },
      { label: 'Newdryve role', value: 'Verified profiles, rates, pickup areas, and real availability' },
    ],
    sections: [
      {
        heading: 'What to check first',
        body: [
          'Start with qualification, insurance, car type, pickup area, price, availability, and whether the instructor teaches near the test centre you are likely to use.',
          'Then look at communication. A good instructor explains progress, gives specific feedback, and helps you understand what each lesson is trying to improve.',
        ],
        items: [
          {
            title: 'ADI status',
            body: 'Approved Driving Instructors are registered to teach for payment. You can use GOV.UK services to find driving schools and instructors.',
          },
          {
            title: 'Fit and communication',
            body: 'You should feel able to ask questions and understand feedback without guessing what went wrong.',
          },
          {
            title: 'Practical availability',
            body: 'A great instructor with no regular slots may not be right if you need weekly momentum.',
          },
        ],
      },
      {
        heading: 'Red flags',
        body: [
          'Be cautious if an instructor is unclear about pricing, repeatedly cancels without notice, avoids discussing progress, pressures you into a very large prepaid block, or makes unsupported claims about pass rates.',
          'Also be careful with route promises. A good instructor prepares you for test-standard driving, not a memorised list of roads.',
        ],
      },
      {
        heading: 'How Newdryve improves the search',
        body: [
          'Newdryve is designed to replace phone-tag with structured profiles and real booking slots. Learners can compare instructor rate, transmission, pickup area, availability, and profile details before committing.',
          'That does not remove the need for judgement, but it makes the first shortlist much stronger and reduces wasted time.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What does ADI mean?',
        a: 'ADI means Approved Driving Instructor. It is the qualification for someone approved to charge for driving lessons.',
      },
      {
        q: 'Should I choose by reviews only?',
        a: 'No. Reviews can help, but also check availability, teaching fit, car type, location, and whether the instructor can prepare you for your likely test centre.',
      },
      {
        q: 'Can I change instructor?',
        a: 'Yes. If lessons are not structured, reliable, or a good fit, changing instructor can be the right move.',
      },
    ],
    related: [
      'driving-lessons/norwich',
      'guides/driving-lesson-cost',
      'guides/how-many-lessons-to-pass',
      'test-centres',
    ],
    sources: [sources.govAdi, sources.govApprovedInstructor],
  },
];

/* The Norwich test-centre pages and the learner guides live in learner-guides.ts. */
export const seoPages: readonly SeoPage[] = [...basePages, ...NORWICH_TEST_CENTRES, ...LEARNER_GUIDES];

export const seoPageMap = new Map(seoPages.map((page) => [page.slug, page]));

/**
 * Pages with their own file in src/pages, which the shared template
 * (pages/[...slug].astro) therefore skips. Their entry above still gives the
 * title, description, h1, questions, sources and related links.
 */
export const OWN_LAYOUT_SLUGS: ReadonlySet<string> = new Set(['test-centres', 'guides/driving-lesson-cost']);

export function getRelatedPages(page: SeoPage) {
  return page.related
    .map((slug) => seoPageMap.get(slug))
    .filter((relatedPage): relatedPage is SeoPage => Boolean(relatedPage));
}

export function pagePath(page: Pick<SeoPage, 'slug'>) {
  return `/${page.slug}`;
}

export function conversionHref() {
  return getAppHref;
}

export function conversionLabel() {
  return 'Get the app';
}
