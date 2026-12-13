/**
 * Sources for the learner guides, checked on 13 December 2026. Every fact a
 * guide states comes from one of these pages (or from Newdryve itself), and
 * the guide lists the pages it relied on.
 *
 * The DVSA figures (pass rates, waiting times) come from the data set "Driving
 * test and theory test data: cars": pass rates by test centre are for April
 * 2025 to March 2026 (tables DRT122A, DRT122C, DRT122E, DRT112A, updated June
 * 2026); waiting times are for November 2026 (table DRT122F, updated
 * 9 December 2026). Update the guides when DVSA publishes new figures.
 */

export type GuideSource = { label: string; href: string };

export const GUIDE_SOURCES = {
  govProvisional: {
    label: 'GOV.UK: Apply for your first provisional driving licence',
    href: 'https://www.gov.uk/apply-first-provisional-driving-licence',
  },
  govLicenceFees: {
    label: 'GOV.UK: Driving licence fees',
    href: 'https://www.gov.uk/driving-licence-fees',
  },
  govLearning: {
    label: 'GOV.UK: Learning to drive',
    href: 'https://www.gov.uk/driving-lessons-learning-to-drive',
  },
  govPracticeFamily: {
    label: 'GOV.UK: Practising with family or friends',
    href: 'https://www.gov.uk/driving-lessons-learning-to-drive/practising-with-family-or-friends',
  },
  govFees: {
    label: 'GOV.UK: Driving test costs',
    href: 'https://www.gov.uk/driving-test-cost',
  },
  govTheoryTest: {
    label: 'GOV.UK: Theory test',
    href: 'https://www.gov.uk/theory-test',
  },
  govBookTheory: {
    label: 'GOV.UK: Book your theory test',
    href: 'https://www.gov.uk/book-theory-test',
  },
  govFindTheoryCentre: {
    label: 'GOV.UK: Find a theory test centre',
    href: 'https://www.gov.uk/find-theory-test-centre',
  },
  govCprQuestions: {
    label: 'GOV.UK: New theory test questions on CPR and defibrillators',
    href: 'https://www.gov.uk/government/news/new-theory-test-questions-aim-to-boost-cardiac-arrest-survival-rate',
  },
  govWhatHappens: {
    label: 'GOV.UK: What happens during the driving test',
    href: 'https://www.gov.uk/driving-test/what-happens-during-test',
  },
  dvsaTestChanges: {
    label: 'DVSA blog: Making adjustments to the driving test (November 2025)',
    href: 'https://despatch.blog.gov.uk/2025/11/19/making-adjustments-to-the-driving-test/',
  },
  govFaultsResult: {
    label: 'GOV.UK: Driving test faults and your result',
    href: 'https://www.gov.uk/driving-test/driving-test-faults-result',
  },
  govTopTen: {
    label: 'GOV.UK: Top 10 reasons for failing the driving test',
    href: 'https://www.gov.uk/government/publications/top-10-reasons-for-failing-the-driving-test/top-10-reasons-for-failing-the-driving-test-in-great-britain',
  },
  govShowMe: {
    label: 'GOV.UK: Car show me, tell me vehicle safety questions',
    href: 'https://www.gov.uk/government/publications/car-show-me-tell-me-vehicle-safety-questions/car-show-me-tell-me-vehicle-safety-questions',
  },
  govWhatToTake: {
    label: 'GOV.UK: What to take to your driving test',
    href: 'https://www.gov.uk/driving-test/what-to-take',
  },
  govOwnCar: {
    label: 'GOV.UK: Using your own car for your driving test',
    href: 'https://www.gov.uk/driving-test/using-your-own-car',
  },
  govBookTest: {
    label: 'GOV.UK: Book your practical driving test',
    href: 'https://www.gov.uk/book-driving-test',
  },
  govBookingRules2026: {
    label: 'GOV.UK: Changes to driving test booking rules in 2026',
    href: 'https://www.gov.uk/guidance/changes-to-driving-test-booking-rules-in-2026',
  },
  govUnofficialBooking: {
    label: 'GOV.UK: End of the road for unofficial driving test booking services',
    href: 'https://www.gov.uk/government/news/end-of-the-road-for-unofficial-driving-test-booking-services',
  },
  govTestCentreMoves: {
    label: 'GOV.UK: Check which driving test centres you can move your test to',
    href: 'https://www.gov.uk/government/publications/check-which-driving-test-centres-you-can-move-your-test-to/check-which-driving-test-centres-you-can-move-your-test-to',
  },
  govChangeTest: {
    label: 'GOV.UK: Change your driving test appointment',
    href: 'https://www.gov.uk/change-driving-test',
  },
  govCancelTest: {
    label: 'GOV.UK: Cancel your driving test',
    href: 'https://www.gov.uk/cancel-driving-test',
  },
  govTenDays: {
    label: 'GOV.UK: New rule for driving test changes and cancellations',
    href: 'https://www.gov.uk/government/news/new-rule-for-driving-test-changes-and-cancellations-to-reduce-waiting-times',
  },
  govExpenses: {
    label: 'GOV.UK: Claim expenses if DVSA cancelled your driving test',
    href: 'https://www.gov.uk/guidance/claim-expenses-if-dvsa-cancelled-your-driving-test',
  },
  govSwap: {
    label: 'GOV.UK: Swapping your driving test with another learner driver',
    href: 'https://www.gov.uk/guidance/swapping-your-driving-test-with-another-learner-driver',
  },
  govTestCentres: {
    label: 'GOV.UK: Find a driving test centre',
    href: 'https://www.gov.uk/find-driving-test-centre',
  },
  dvsaCarData: {
    label: 'DVSA: Driving test and theory test data (cars)',
    href: 'https://www.gov.uk/government/statistical-data-sets/driving-test-and-theory-test-data-cars',
  },
  dsaRoutes2010: {
    label: 'DSA: test routes no longer published (September 2010)',
    href: 'https://www.wired-gov.net/wg/wg-news-1.nsf/print/Real+driving+experience+for+learners+09092010121238',
  },
  readyToPassSupervising: {
    label: 'Ready to Pass: Rules for supervising a learner driver',
    href: 'https://readytopass.campaign.gov.uk/helping-learner-driver/rules-for-supervising-learner-driver/',
  },
  readyToPassToolkit: {
    label: 'Ready to Pass: Campaign toolkit for driving instructors',
    href: 'https://readytopass.campaign.gov.uk/campaign-toolkit/driving-instructors/',
  },
  legislationSupervisor: {
    label: 'legislation.gov.uk: Motor Vehicles (Driving Licences) Regulations 1999, regulation 17',
    href: 'https://www.legislation.gov.uk/uksi/1999/2864/regulation/17',
  },
  govMotorways2018: {
    label: 'GOV.UK: Learner drivers allowed on motorways from 2018',
    href: 'https://www.gov.uk/government/news/learner-drivers-will-be-allowed-on-motorways-from-2018',
  },
  govPhones: {
    label: 'GOV.UK: Using mobile phones when driving: the law',
    href: 'https://www.gov.uk/using-mobile-phones-when-driving-the-law',
  },
  govNewDrivers: {
    label: 'GOV.UK: Penalty points for new drivers',
    href: 'https://www.gov.uk/penalty-points-endorsements/new-drivers',
  },
  govPassPlus: {
    label: 'GOV.UK: Pass Plus',
    href: 'https://www.gov.uk/pass-plus',
  },
  govRoadSafetyStrategy: {
    label: 'GOV.UK: Road Safety Strategy (January 2026)',
    href: 'https://www.gov.uk/government/news/thousands-of-lives-to-be-saved-under-bold-new-road-safety-strategy',
  },
  govMinLearning: {
    label: 'GOV.UK: Minimum learning period consultation',
    href: 'https://www.gov.uk/government/consultations/introducing-a-minimum-learning-period-for-learner-drivers/introducing-a-minimum-learning-period-for-learner-drivers-category-b-driving-licence',
  },
  govNonGb: {
    label: 'GOV.UK: Driving in Great Britain on a non-GB licence',
    href: 'https://www.gov.uk/driving-nongb-licence',
  },
  govExchange: {
    label: 'GOV.UK: Exchange a foreign driving licence',
    href: 'https://www.gov.uk/exchange-nongb-driving-licence',
  },
  govTheoryPassNumber: {
    label: 'GOV.UK: Theory test pass certificate number',
    href: 'https://www.gov.uk/find-theory-test-pass-number',
  },
  govWaitData: {
    label: 'GOV.UK: Car practical driving test waiting times',
    href: 'https://www.gov.uk/government/statistical-data-sets/car-practical-driving-test-waiting-times',
  },
  racCost: {
    label: 'RAC: Cost of learning to drive',
    href: 'https://www.rac.co.uk/drive/advice/learning-to-drive/how-much-does-it-cost-to-learn-to-drive/',
  },
  ueaVehicleRegs: {
    label: 'UEA: Vehicle regulations (February 2019)',
    href: 'https://assets.uea.ac.uk/f/185167/x/b95c4c68fa/university_vehicle_regulations_february-2019-v4.pdf',
  },
  ueaParking: {
    label: 'UEA: Car parking',
    href: 'https://www.uea.ac.uk/about/information-for-visitors/travel-and-transport/car-parking',
  },
  highwaysNdr: {
    label: 'Highways Magazine: Driving instructor trains Norfolk motorists on NDR roundabouts',
    href: 'https://www.highwaysmagazine.co.uk/Driving-instructor-trains-Norfolk-motorists-on-different-roundabouts/4469',
  },
} as const satisfies Record<string, GuideSource>;
