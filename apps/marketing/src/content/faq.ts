/**
 * Every question on /faq, grouped by who is asking and then by topic.
 *
 * Rule for this file, as for config/site.ts: an answer says only what the app
 * does today. Each one was checked against the app repo (src/native/v2, the
 * backend modules and docs/contracts) in December 2026. Where something is
 * switched on per school or per account by Newdryve (school listings, the
 * WhatsApp diary), the answer says so rather than promising it to everyone.
 *
 * The "learning to drive" questions are different: they are general questions
 * learners ask about licences, lessons and tests, answered from GOV.UK and DVSA
 * (checked 13 December 2026). Each links to the guide that answers it in full
 * and lists the sources; when a rule or a figure changes, change both.
 *
 * When the app changes, change the answer here; the page, the search, the
 * FAQPage structured data and the WhatsApp assistant (/faq.json) all read from
 * this list. The assistant sends an answer word for word, so keep each one
 * plain text and under 800 characters.
 */

import type { FaqItem } from '../lib/schema';
import { BRAND, PRICING } from '../config/site';

type Question = { q: string; a: string; more?: FaqItem['more'] };

/** A link to the guide that answers a question in full. */
const guide = (slug: string, label: string): FaqItem['more'] => ({ href: `/${slug}`, label });

export type FaqGroup = {
  id: string;
  title: string;
  items: readonly FaqItem[];
};

export type FaqAudience = {
  /** Anchor on /faq, e.g. /faq#learners. */
  id: string;
  /** Section heading, lowercase like every heading on the site. */
  title: string;
  /** Label for the jump links in the hero. */
  nav: string;
  intro: string;
  groups: readonly FaqGroup[];
};

type Draft = Omit<FaqAudience, 'groups'> & {
  groups: readonly { id: string; title: string; items: readonly Question[] }[];
};

const SUPPORT = BRAND.supportEmail;
const HELLO = BRAND.email;

const LEARNERS: Draft = {
  id: 'learners',
  title: 'for learners',
  nav: 'Learners',
  intro:
    'Finding an instructor, booking and paying for lessons, cancelling, and following your progress to your test.',
  groups: [
    {
      id: 'getting-started',
      title: 'Getting started',
      items: [
        {
          q: 'Is Newdryve free for learners?',
          a: 'Yes. There is no booking fee and no subscription. You pay your instructor the lesson price you see before you book, and nothing to Newdryve.',
        },
        {
          q: 'Where is Newdryve available?',
          a: 'We are live in Norwich and the wider NR postcode area, and adding areas as instructors join. Check your postcode on the newdryve.com home page. If we are not in your area yet, join the waitlist and we will tell you when we are.',
        },
        {
          q: 'How old do I need to be?',
          a: 'At least 17, the age you can start driving on UK roads. If you are under 18, you confirm that a parent or guardian has agreed to you using Newdryve.',
        },
        {
          q: 'Do I need a provisional licence?',
          a: 'Yes, you need a valid provisional or full licence to drive in your lessons. Newdryve does not ask for your licence number: your instructor checks your profile photo against your provisional licence at your first lesson.',
        },
        {
          q: 'How do I sign up?',
          a: 'Download Newdryve from the App Store or Google Play and create an account with your name, email, date of birth and a password. You confirm your email with a code, accept the Terms, and can then browse instructors straight away.',
        },
        {
          q: 'What does the app ask me when I set up my profile?',
          a: 'Eight short steps that take about a minute: your driving experience, your date of birth and UK mobile, the languages you speak, whether you want manual or automatic and a male or female instructor, your goal, how confident you feel and when you are usually free, the test centres near you, and a profile photo. You can skip it and finish later, but it has to be done before your first booking.',
        },
        {
          q: 'Why do you need a photo of me?',
          a: 'So your instructor knows who they are picking up. They check it against your provisional licence at your first lesson. Only instructors you request a lesson from can see it, and Newdryve does not use facial recognition.',
        },
        {
          q: 'Why do you need my mobile number?',
          a: 'We text you about your lessons: confirmations, reminders and changes. It has to be a UK mobile, because lesson texts only go to UK numbers.',
        },
        {
          q: 'My instructor already teaches me. Can I use Newdryve with them?',
          a: 'Yes, if they are on Newdryve. If they teach for a driving school, they can send you a link for each lesson: open it, download the app, add a card and confirm, and the lesson is booked and your account is linked to them. Otherwise find them by name in Discover and book. Until you join, they can keep you as a private learner and send you a page with your lessons, hours and progress.',
        },
        {
          q: 'My instructor sent me a link to confirm a lesson. What do I do?',
          a: 'Open it on your phone, download Newdryve if you do not have it, sign in or create an account, then check the time and price, add a card and confirm. The lesson is booked straight away. A link lasts up to 72 hours and stops an hour before the lesson, so ask your instructor for a new one if it has run out.',
        },
      ],
    },
    {
      id: 'finding',
      title: 'Finding an instructor',
      items: [
        {
          q: 'Are Newdryve instructors qualified?',
          a: 'Every instructor is a DVSA-approved driving instructor (ADI). Before a profile goes live we check, with the instructor’s permission, that their ADI registration is current, through the GOV.UK directory or with DVSA directly. DVSA carries out the criminal-record checks that ADI registration needs.',
        },
        {
          q: 'How do I find an instructor?',
          a: 'Discover lists the instructors who cover your area, with their hourly price, gearbox, languages, car, specialisms and the test centres they use. You can filter by manual or automatic, mock tests and top rated, search by name, car or speciality, and narrow it down by instructor gender and what they are good at, such as nervous learners, complete beginners or getting test-ready.',
        },
        {
          q: 'Can I find an instructor who speaks my language?',
          a: 'Yes. You tell us the languages you speak when you set up, and we match you with instructors who speak them. Instructors list every language they teach in, and British Sign Language is one of the options.',
        },
        {
          q: 'Can I choose a female or male instructor?',
          a: 'Yes. Set a preference when you set up your profile, or filter by instructor gender in Discover.',
        },
        {
          q: 'What does “top rated” mean?',
          a: 'Instructors with an average rating of 4.9 or more from learners’ reviews.',
        },
        {
          q: 'Do instructors show their pass rate?',
          a: 'Only if they choose to, and only once they have at least 10 test results in the last 12 months, so the number means something.',
        },
        {
          q: 'Can I book a driving school rather than one instructor?',
          a: 'Where a driving school is listed on Newdryve, it appears as one listing marked Driving school, with its price range, rating and cancellation policy. You can pick a named instructor or let the school match you with a free one. You pay the price of the instructor you are matched with, within the range shown.',
        },
        {
          q: 'What if there are no instructors near me?',
          a: 'Register your interest in the app, or join the waitlist on newdryve.com. We add areas as instructors join and will tell you when we reach you.',
        },
        {
          q: 'I have an invite link from an instructor. What do I do?',
          a: 'Open it on your phone. If Newdryve is installed, it opens the app with that instructor already picked. On Android this still works if you install the app first. On iPhone, install Newdryve, then open the link again or enter the code under Discover, Have an invite code? Invite links last 30 days.',
        },
      ],
    },
    {
      id: 'booking',
      title: 'Booking lessons',
      items: [
        {
          q: 'How do I book a lesson?',
          a: 'Choose an instructor, pick the lesson length, set your pick-up point, then choose a day and a time from their real availability. Your booking goes to the instructor as a request, and the app shows that you are waiting for them to confirm.',
        },
        {
          q: 'Is my lesson confirmed straight away?',
          a: 'Not until your instructor accepts it. You can withdraw a request free at any time before then. If they do not answer in time, the request closes 30 minutes before the lesson and you are not charged.',
        },
        {
          q: 'What lesson lengths can I book?',
          a: 'Lessons are 1 hour, 90 minutes or 2 hours, and some instructors also offer mock test lessons. Each instructor chooses which they offer, and you see the exact price of each before you book.',
        },
        {
          q: 'Do I need to add a card to book?',
          a: 'Yes. A saved card is needed before you can book, even when the lesson is paid with hours you bought from your instructor; it is not charged for those lessons. The exception is a lesson paid with hours you bought from a driving school. Single lessons are charged after the lesson. A block, or a school’s trial lesson sold in the app, is paid when you buy it.',
        },
        {
          q: 'How far ahead can I book, and how late?',
          a: 'Up to 90 days ahead, and up to 30 minutes before the start, so your instructor has time to reach you.',
        },
        {
          q: 'Can I request lots of lessons at once?',
          a: 'If you buy a block in the app, you plan every lesson of it before you pay. Otherwise each request is for one lesson: you can have up to 3 waiting with one instructor and 10 in total. You can never hold two lessons that overlap.',
        },
        {
          q: 'Where will my instructor pick me up?',
          a: 'Wherever you choose: search for an address, use a saved place (Home or Work) or use your current location. The pin snaps to the nearest road. The pick-up has to be inside the instructor’s area, and the times you see already allow for their travel to you.',
        },
        {
          q: 'My instructor suggested a different pick-up. Do I have to accept?',
          a: 'No. You can accept the new pick-up or keep yours. If you keep yours on a request, it stays with your instructor to confirm or decline. On a confirmed lesson nothing is cancelled and you are collected from your original spot. There is no charge either way.',
        },
        {
          q: 'Can I move a lesson to another time?',
          a: 'Yes. Ask to reschedule up to 1 hour before the lesson; your instructor has until 30 minutes before the original time to accept. When you ask, you choose what happens if they cannot: keep the original lesson, or cancel it at what cancelling would have cost when you asked. A moved lesson keeps its price and length.',
        },
        {
          q: 'Can my instructor turn down a reschedule?',
          a: 'Yes, but they have to give a reason and offer you another time. You can also withdraw your own request free.',
        },
      ],
    },
    {
      id: 'paying',
      title: 'Paying for lessons',
      items: [
        {
          q: 'When am I charged?',
          a: 'After the lesson for a single lesson, never when you book. At the end your instructor charges your saved card, records that you paid by cash or bank transfer, or marks it as no charge. Two things are paid when you buy them: a block of hours, and a driving school’s trial lesson where the school sells it in the app. Lessons paid with hours you already have are not charged again.',
        },
        {
          q: 'How can I pay?',
          a: 'With the card saved in the app, in cash or by bank transfer. Your instructor records which at the end of each lesson, so agree with them how you would like to pay.',
        },
        {
          q: 'Is my card safe?',
          a: 'Card details are collected and held by Stripe. Newdryve only keeps Stripe’s reference to your card, never the full number. Your bank may ask you to approve a payment with 3D Secure.',
        },
        {
          q: 'Can I use Apple Pay or Google Pay?',
          a: 'Not at the moment. Save a debit or credit card in the app instead.',
        },
        {
          q: 'What if my lesson finishes early or runs over?',
          a: 'Finishing early still costs the booked price. If a lesson runs over, the first 5 minutes are free, then each minute is charged at the lesson’s rate: a £40 hour that runs to 1 hour 15 minutes costs £46.67. You both get a notification if a lesson is still going 30 minutes past its booked end.',
        },
        {
          q: 'What happens if my card payment fails?',
          a: 'We try the card again automatically, up to three times, and sooner if you add a new card. Until the lesson is paid you cannot book or reschedule other lessons. Pay with Pay now in the app, or settle it with your instructor.',
        },
        {
          q: 'Why can’t I book new lessons?',
          a: 'Usually because a lesson you have had has not been paid. Booking and adding cards pause until it is settled, and the pause also covers any other account with the same full name and date of birth, or the same card. Pay it with Pay now or sort it out with your instructor.',
        },
        {
          q: 'How do I know what I paid?',
          a: 'Each lesson shows how it was paid, for example “Paid £40 by card” or “Paid in cash”, and you get a notification when a card charge goes through.',
        },
        {
          q: 'Does Newdryve take a cut of what I pay?',
          a: 'No. Card payments go straight to your instructor’s own Stripe account, and Newdryve takes 0% of lesson payments and cancellation fees.',
        },
        {
          q: 'Can I pay for a block of lessons?',
          a: 'Yes, where it is offered. Some driving schools sell blocks in the app: you see the price for your postcode, plan every lesson, and pay by card. Some schools also sell packages you pay them for directly. If you buy a block from your own instructor outside the app, they can record it so your lessons count down against it.',
        },
        {
          q: 'Why does a school ask for my postcode before showing prices?',
          a: 'Because its prices can depend on where you are picked up, whether you want manual or automatic, and whether the lesson is off-peak or peak. Off-peak is Monday to Friday, 8am to 5pm. Evenings and weekends are peak, and so are school holidays for manual lessons.',
        },
        {
          q: 'What can I book first with a school that sells blocks?',
          a: 'If you are new to the school, its trial lesson, where it has one, or its new-learner block, where it sells one. You choose one or the other. After your trial you can buy the school’s first block or pay for lessons one at a time. After the first block, you can buy more blocks from your own instructor where they offer them.',
        },
        {
          q: 'I already have an instructor. Can I buy a block from them in the app?',
          a: 'Yes, if they teach for a school that sells blocks in the app, take app bookings and can take card payments. Confirm a lesson from a link they send you first: that links your account to them. You then skip the new-learner trial and first block, and can buy their block from the start. If you first came through the school, you buy the school’s first block before your instructor’s.',
        },
        {
          q: 'Do block hours run out?',
          a: 'Hours you buy from an instructor never expire. Hours you buy from a driving school do: the app shows the date. Each block also says which times it covers, so off-peak hours cannot pay for a peak lesson.',
        },
        {
          q: 'I paid my instructor for hours before I joined. Will I be charged again?',
          a: 'No, as long as your instructor has recorded those hours and your account is linked to them. Lessons your hours cover come off your balance and your card is not charged. You still need a card saved, and it is charged for any lesson your hours do not cover.',
        },
      ],
    },
    {
      id: 'cancelling',
      title: 'Cancelling and no-shows',
      items: [
        {
          q: 'What happens if I cancel a lesson?',
          a: 'It depends on your instructor’s cancellation policy, which is shown before you book and stays fixed for that lesson even if they change it later. Each instructor or driving school chooses how much notice they need, from 2 to 72 hours, and whether cancelling after that costs nothing, half or the full price. Inside the last 30 minutes, cancelling always costs the full price. The default is free up to 24 hours before, then half the lesson price.',
        },
        {
          q: 'How do I know what cancelling will cost me?',
          a: 'The app shows the exact amount before you confirm. If there is a fee you tick to agree to it, and it is charged to your saved card. You are never asked for a reason.',
        },
        {
          q: 'Who gets my cancellation fee?',
          a: 'Your instructor. Newdryve takes none of it.',
        },
        {
          q: 'Can I withdraw a request my instructor has not accepted?',
          a: 'Yes, and it is always free.',
        },
        {
          q: 'What if my instructor cancels?',
          a: 'You are never charged when your instructor cancels, including when they are off sick or block out the time.',
        },
        {
          q: 'What happens if I miss a lesson?',
          a: 'If you do not turn up, your instructor can record a no-show. You are told straight away, and the full lesson price is charged 72 hours later unless your instructor forgives it. If the lesson was paid with a school’s hours, the hours are used instead.',
        },
        {
          q: 'I was marked as a no-show but I was there. What can I do?',
          a: `Message your instructor, or email ${SUPPORT} to dispute it. A dispute does not pause the charge, so get in touch as soon as you can.`,
        },
        {
          q: 'Can my instructor waive a fee?',
          a: 'Yes. Instructors can forgive a late-cancellation or no-show fee, even before it is due, and refund a cancellation fee they have already charged.',
        },
        {
          q: 'Can I cancel once the lesson time has passed?',
          a: 'No. A lesson that has started cannot be cancelled, and once its time has passed without it starting, your instructor records what happened.',
        },
      ],
    },
    {
      id: 'lessons',
      title: 'During and after your lesson',
      items: [
        {
          q: 'Can I see where my instructor is?',
          a: 'When your instructor taps On my way, from 45 minutes before the lesson, you can follow their car on a map until they pick you up. Only you and your instructor can see it, and sharing stops at pick-up, when they stop it, or 30 minutes after the start.',
        },
        {
          q: 'What is the code at the start of a lesson for?',
          a: 'It confirms you were there. Scan the QR code on your instructor’s phone, or type the 6-digit code it shows. It works without signal.',
        },
        {
          q: 'Why am I being asked whether I was in my lesson?',
          a: 'We ask when a lesson was started without your phone confirming it and was then charged to your card. If you say you were not there, Newdryve support emails you about it. Your instructor is not told, and nothing changes until support has looked into it.',
        },
        {
          q: 'What is in my lesson recap?',
          a: 'Your instructor’s note, up to two skills to practise next, the skills they updated, any mock test result, any Road Board diagrams they drew, and how the lesson was paid.',
        },
        {
          q: 'How do I track my progress?',
          a: 'Your progress follows the 27 skills the DVSA practical test covers. Each one moves through the DVSA’s five levels, from Introduced to Reflection, and counts as signed off once you can do it independently. The app shows how many you have signed off and what to focus on next.',
        },
        {
          q: 'How do I know when I am ready for my test?',
          a: 'You see Test ready when every skill is signed off, or when your instructor marks you test ready. Your instructor’s call counts for more than the skill count.',
        },
        {
          q: 'Will I see my mock test results?',
          a: 'Yes, with your faults by section, worst first. As on the real test, a pass means 15 or fewer driving faults and no serious or dangerous faults.',
        },
        {
          q: 'What is Road Board?',
          a: 'A drawing tool your instructor can use to explain a roundabout, junction, dual carriageway or parking manoeuvre, moving cars, buses, lorries and cyclists through the layout. Diagrams from your lesson appear in your recap once the lesson is complete.',
        },
        {
          q: 'What is the AI progress summary?',
          a: 'After your first completed lesson you can get a short AI-written summary of your lessons: the same handover your instructors see. AI summaries can be inaccurate, so check anything important with your instructor.',
        },
        {
          q: 'Can I leave a review?',
          a: 'Yes, after a completed lesson: 1 to 5 stars and an optional comment of up to 1,000 characters, one review per lesson. Reviews show your first name and the initial of your surname.',
        },
      ],
    },
    {
      id: 'tests',
      title: 'Your driving test',
      items: [
        {
          q: 'Do I record my test in Newdryve?',
          a: 'Your instructor records your test and its result. You see when they mark you test ready, and when you pass.',
        },
        {
          q: 'Will the app tell me if I failed?',
          a: 'No. Your instructor records every result, but the app only tells you about a pass, so a fail never arrives as a notification. Talk to your instructor about what to work on next.',
        },
        {
          q: 'Can I change my test centre?',
          a: 'Yes, under Test location. Changing it does not cancel any lessons, and your progress carries over. The nearest centres are worked out on your phone, so your location is not sent to us.',
        },
      ],
    },
    {
      id: 'messages',
      title: 'Messages and safety',
      items: [
        {
          q: 'Can I message an instructor before I book?',
          a: 'Yes. You can start conversations with up to 10 new instructors in any 24 hours. There is no such limit with instructors you have booked.',
        },
        {
          q: 'How do I block someone?',
          a: 'Use the shield menu in your conversation with them. Blocking is private: they are not told, they just see that messaging is not available. Upcoming lessons between you are cancelled and are not restored if you unblock. Undo a block in Account, Blocked accounts.',
        },
        {
          q: 'Does blocking my instructor cost anything?',
          a: 'Lessons inside the notice period cost what cancelling them would, unless you report a safety concern when you block. Lessons further away are cancelled free.',
        },
        {
          q: 'How do I report a safety concern?',
          a: 'Use the shield menu in the conversation, choose harassment, safety concern, scam or other, and add details. Reports go straight to the Newdryve team. Newdryve is not an emergency service: if you are in danger, call 999.',
        },
        {
          q: 'What notifications will I get?',
          a: 'Reminders 24 hours and 1 hour before each lesson, updates on your requests and reschedules, when your instructor is on their way, charges and new messages. Lesson changes and charges are always texted to you. You can turn other texts and push notifications on or off in Account, Notification settings.',
        },
      ],
    },
  ],
};

const LEARNING_TO_DRIVE: Draft = {
  id: 'learning-to-drive',
  title: 'learning to drive',
  nav: 'Learning to drive',
  intro:
    'General questions about licences, lessons, the theory and practical tests and testing in Norwich, answered from GOV.UK and DVSA. Each links to a full guide with its sources.',
  groups: [
    {
      id: 'licence',
      title: 'Your licence and practice',
      items: [
        {
          q: 'How old do you have to be to learn to drive?',
          a: 'You can apply for a provisional licence at 15 years and 9 months, and drive a car from 17. If you get the enhanced rate of the PIP mobility component, you can drive from 16.',
          more: guide('guides/provisional-driving-licence', 'Getting your provisional licence'),
        },
        {
          q: 'How much is a provisional driving licence?',
          a: '£34 online or £43 by post. If you apply online it should arrive within a week.',
          more: guide('guides/provisional-driving-licence', 'Getting your provisional licence'),
        },
        {
          q: 'Who can supervise a learner driver?',
          a: 'Someone aged 21 or over, qualified to drive that type of car, who has held a full licence for 3 years. They cannot be paid for it, not even fuel money, unless they are an approved driving instructor.',
          more: guide('guides/practising-with-family-and-friends', 'Practising with family or friends'),
        },
        {
          q: 'Can learner drivers drive on the motorway?',
          a: 'Only with an approved driving instructor in a car with dual controls. Never with family or friends.',
          more: guide('guides/practising-with-family-and-friends', 'Practising with family or friends'),
        },
        {
          q: 'Can learner drivers drive at night?',
          a: 'Yes, at any time of day or night, as long as someone who meets the supervisor rules is with you.',
          more: guide('guides/practising-with-family-and-friends', 'Practising with family or friends'),
        },
        {
          q: 'Can I drive in the UK on a licence from another country?',
          a: 'With a licence from outside the EU and EEA, usually for 12 months after you become resident. After that you exchange it, if your country is on the designated list, or take the GB tests.',
          more: guide('guides/driving-in-the-uk-on-a-foreign-licence', 'Driving on a foreign licence'),
        },
      ],
    },
    {
      id: 'lessons',
      title: 'Lessons',
      items: [
        {
          q: 'How many driving lessons do I need?',
          a: 'There is no set number. Studies cited by the Department for Transport found learners averaged 37 to 52 hours with an instructor, plus 13 to 20 hours of private practice.',
          more: guide('guides/how-many-lessons-to-pass', 'How many lessons you need'),
        },
        {
          q: 'How much do driving lessons cost?',
          a: `Instructors set their own prices; RAC puts a UK lesson at roughly £35 to £50 an hour, and it can be more in London. On ${BRAND.name} you see each instructor’s price before you book, and pay no booking fee.`,
          more: guide('guides/driving-lesson-cost', 'What lessons cost'),
        },
        {
          q: 'Should I learn in a manual or an automatic?',
          a: 'It depends on the cars you will drive. If you pass in an automatic, you can only drive automatics; a manual pass lets you drive both.',
          more: guide('guides/manual-vs-automatic', 'Manual or automatic'),
        },
        {
          q: 'Can I start lessons before my theory test?',
          a: 'Yes. You need a provisional licence to start lessons. You only need the theory pass to book your practical test.',
          more: guide('guides/theory-test', 'The theory test'),
        },
        {
          q: 'Can I learn to drive while I am a student in Norwich?',
          a: 'Yes. Lessons, the theory test (on Surrey Street) and the practical test (at Peachman Way) can all be taken in Norwich.',
          more: guide('guides/learning-to-drive-as-a-student-in-norwich', 'Learning to drive as a student'),
        },
      ],
    },
    {
      id: 'theory',
      title: 'The theory test',
      items: [
        {
          q: 'How many questions are on the theory test?',
          a: '50 multiple-choice questions in 57 minutes, with a pass mark of 43. Then 14 hazard perception clips, with a pass mark of 44 out of 75. You must pass both parts.',
          more: guide('guides/theory-test', 'The theory test'),
        },
        {
          q: 'How much is the theory test?',
          a: '£23 for a car theory test, booked on GOV.UK.',
          more: guide('guides/theory-test', 'The theory test'),
        },
        {
          q: 'How long does a theory test pass last?',
          a: '2 years. If you have not passed your practical test by then, you take the theory test again.',
          more: guide('guides/theory-test', 'The theory test'),
        },
        {
          q: 'Where is the theory test centre in Norwich?',
          a: 'First Floor, 25–27 Surrey Street, Norwich NR1 3NX. Check the address on your booking confirmation.',
          more: guide('guides/theory-test', 'The theory test'),
        },
      ],
    },
    {
      id: 'practical',
      title: 'The practical test',
      items: [
        {
          q: 'How much is the driving test?',
          a: '£62 on a weekday, or £75 on an evening (from 4:30pm), weekend or bank holiday.',
          more: guide('guides/how-to-book-driving-test', 'Booking your test'),
        },
        {
          q: 'Can my instructor book my driving test?',
          a: 'No. Since 12 May 2026 only the learner can book or manage their own test, and it is against the law for anyone else to book it for you.',
          more: guide('guides/how-to-book-driving-test', 'Booking your test'),
        },
        {
          q: 'How many times can I change my driving test?',
          a: 'Twice per booking, since 31 March 2026, and you need to give 10 full working days’ notice or you lose the fee.',
          more: guide('guides/how-to-book-driving-test', 'Booking your test'),
        },
        {
          q: 'Are driving test cancellation apps allowed?',
          a: 'No. Cancellation-finder apps and bots have not been allowed since 12 May 2026. Look for earlier dates yourself on GOV.UK.',
          more: guide('guides/driving-test-waiting-times', 'Driving test waiting times'),
        },
        {
          q: 'How long is the driving test?',
          a: 'About 35 minutes, since the changes on 24 November 2025, including 20 to 35 minutes of independent driving.',
          more: guide('guides/what-happens-on-the-driving-test', 'What happens on the test'),
        },
        {
          q: 'How many minors can you get and still pass?',
          a: '15. A 16th driving fault, or any serious or dangerous fault, is a fail.',
          more: guide('guides/why-people-fail-the-driving-test', 'Why people fail'),
        },
        {
          q: 'What are the show me, tell me questions?',
          a: 'Vehicle safety questions: one “tell me” before you drive and one “show me” while you drive, from a list of 21. Getting one or both wrong is 1 driving fault.',
          more: guide('guides/show-me-tell-me-questions', 'All 21 show me, tell me questions'),
        },
        {
          q: 'What do I need to take to my driving test?',
          a: 'Your UK driving licence and a car that meets the rules. If you forget your licence, the test is cancelled and you do not get your money back.',
          more: guide('guides/driving-test-day-checklist', 'Test day checklist'),
        },
        {
          q: 'How soon can I retake my driving test after failing?',
          a: 'The new test must be at least 10 working days after the one you failed. You can book it straight away.',
          more: guide('guides/failed-driving-test-what-next', 'If you fail your test'),
        },
      ],
    },
    {
      id: 'norwich',
      title: 'Testing in Norwich',
      items: [
        {
          q: 'Where is the driving test centre in Norwich?',
          a: 'Peachman Way, Broadland Business Park, Norwich NR7 0WE. The Jupiter Road centre in Hellesdon closed on 31 October 2026.',
          more: guide('test-centres/norwich-peachman-way', 'Norwich Peachman Way test centre'),
        },
        {
          q: 'What is the pass rate at Norwich driving test centre?',
          a: '61.7% at Peachman Way from April 2025 to March 2026, against 50.0% across Great Britain, according to DVSA.',
          more: guide('guides/norwich-driving-test-pass-rate', 'Norwich pass rate'),
        },
        {
          q: 'How long is the wait for a driving test in Norwich?',
          a: 'The median wait at Peachman Way was 10.7 weeks from booking to test in November 2026, according to DVSA.',
          more: guide('guides/driving-test-waiting-times', 'Driving test waiting times'),
        },
        {
          q: 'Can I move my Norwich test to another centre?',
          a: 'Only to Lowestoft, Bury St Edmunds or King’s Lynn, the 3 centres nearest Peachman Way, or back to the centre you first booked.',
          more: guide('guides/how-to-book-driving-test', 'Booking your test'),
        },
        {
          q: 'Are there official Norwich driving test routes?',
          a: 'No. DVSA stopped publishing test routes in 2010, and route lists online are unofficial.',
          more: guide('guides/peachman-way-test-routes', 'What to practise for Peachman Way'),
        },
      ],
    },
    {
      id: 'after',
      title: 'After you pass',
      items: [
        {
          q: 'Can I drive straight after passing my test?',
          a: 'Yes, before your full licence arrives, as long as you have insurance that lets you drive without supervision.',
          more: guide('guides/new-driver-rules', 'New driver rules'),
        },
        {
          q: 'What happens if a new driver gets 6 points?',
          a: 'If you reach 6 or more points within 2 years of passing, your licence is revoked and you have to retake both tests.',
          more: guide('guides/new-driver-rules', 'New driver rules'),
        },
        {
          q: 'Do I have to use P plates?',
          a: 'No, they are optional.',
          more: guide('guides/new-driver-rules', 'New driver rules'),
        },
      ],
    },
  ],
};

const SOLO_INSTRUCTORS: Draft = {
  id: 'instructors',
  title: 'for independent instructors',
  nav: 'Independent instructors',
  intro:
    'Joining, membership, your listing and diary, cancellations, getting paid and the teaching tools, for instructors who work for themselves.',
  groups: [
    {
      id: 'joining',
      title: 'Joining',
      items: [
        {
          q: 'Who can join Newdryve as an instructor?',
          a: 'Qualified driving instructors (ADIs) with a current registration. Newdryve is starting in Norwich and Norfolk; if you teach elsewhere in Great Britain you can still apply and we will tell you when we reach you.',
        },
        {
          q: 'Can trainee instructors (PDIs) join?',
          a: 'Not at the moment. The application needs a current ADI number and badge, so it is open to fully qualified ADIs.',
        },
        {
          q: 'How do I apply?',
          a: 'On newdryve.com/instructors/apply; there is no instructor sign-up inside the app. The form has five steps: about you, sign-in, the DVSA check, your teaching (price, gearbox, languages, specialisms, test centres and lesson lengths) and your availability. You confirm your email with a 6-digit code and choose your own password. Every application is reviewed by a person.',
        },
        {
          q: 'What do you check before I go live?',
          a: 'With your permission, we check your name and ADI number against the GOV.UK instructor directory or with DVSA to confirm your registration is current, and that your badge has not expired. A photo of your badge is optional supporting evidence and is deleted once we have decided.',
        },
        {
          q: 'Do I need to send a DBS certificate?',
          a: 'No. DVSA already carries out the criminal-record checks ADI registration needs. We only confirm your registration is current.',
        },
        {
          q: 'Can I sign in while my application is being reviewed?',
          a: 'No. Your account is created when you apply, but you can sign in once we have approved you and your membership is set up. We email you as soon as you are in.',
        },
        {
          q: 'I signed up as a learner by mistake. What now?',
          a: 'While you are still setting up, tap Sign up as an instructor instead: it deletes the learner account and opens the instructor application, where you can use the same email. If you have finished setting up, delete the learner account in Account, Delete account, then apply. Deleting an account cannot be undone.',
        },
        {
          q: 'What happens after I am approved?',
          a: 'We email you a link to set up your membership with Stripe. Once Stripe confirms it, you can sign in and the app walks you through the rest: connecting payouts, setting the area you cover and reviewing your profile before it goes live.',
        },
      ],
    },
    {
      id: 'membership',
      title: 'Membership and cost',
      items: [
        {
          q: 'What does Newdryve cost an instructor?',
          a: `${PRICING.monthlyWithPeriod} membership, with ${PRICING.commission} Newdryve commission on your lessons and cancellation fees. Stripe’s standard processing fee applies only when a learner pays by card. Your activation email and Stripe’s checkout show the exact amount before you confirm.`,
        },
        {
          q: 'Is there a free trial?',
          a: 'If we offer you one, your activation email says how long it is. Stripe still takes your card details to set up the membership, but you are not charged until the trial ends. A trial only applies to your first membership.',
        },
        {
          q: 'Do you take commission on my lessons?',
          a: `No. Newdryve takes ${PRICING.commission} of lesson payments, cancellation fees and no-show fees. Card payments are made on your own Stripe account, and only Stripe’s actual fee comes off them. Cash and bank transfers cost you nothing.`,
        },
        {
          q: 'How do I cancel my membership?',
          a: `Email ${SUPPORT}. Your membership stays active until the end of the billing period you have paid for, which is not refunded.`,
        },
        {
          q: 'What happens if a membership payment fails?',
          a: `Stripe retries it and you stay listed while it does. If the membership ends unpaid, your profile comes out of search until it is sorted. Email ${SUPPORT} and we will help.`,
        },
        {
          q: 'Can I pause my membership?',
          a: 'Not as an independent instructor. Pausing for a month is a feature of school seats; on your own you can cancel instead.',
        },
      ],
    },
    {
      id: 'listing',
      title: 'Your profile and getting found',
      items: [
        {
          q: 'When will learners be able to find me?',
          a: 'Once your account is active, your ADI registration is confirmed, your membership is set up, Stripe payouts are connected, your area is set and we have approved your profile. The setup checklist in the app shows what is done and what is left.',
        },
        {
          q: 'What do learners see on my profile?',
          a: 'Your name, hourly price, about you, gearbox, languages, car, town, specialisms, the test centres you use and the area you cover, plus your rating. You can preview your profile exactly as learners see it.',
        },
        {
          q: 'How do I set the area I cover?',
          a: 'Choose a radius of 5 to 30 miles, or a drive time of 15 to 60 minutes. You can add up to 60 extra postcode districts to reach further; learners do not see that list.',
        },
        {
          q: 'Can I avoid long drives to far pick-ups?',
          a: 'Yes, with two optional travel rules, both off until you turn them on. Head home: towards the end of your day, pick-ups have to be closer to home, within 15 miles in your last 3 hours, 8 miles in your last 2 and 3 miles in your last hour. Far pick-ups: a pick-up up to 3 miles outside your area, or more than 10 miles from your lesson before or after, has to be booked as one of your longer lessons. Your home postcode is never shown.',
        },
        {
          q: 'Can I take myself out of search?',
          a: 'Yes, you can unlist yourself at any time. Learners with lessons already booked can still see you. To come back, confirm your listing again.',
        },
        {
          q: 'How do I bring my existing pupils onto Newdryve?',
          a: 'Ask them to download Newdryve and find you by name in Discover; then they book with you like any learner. Until they do, keep them in your diary as private learners. If you teach for a driving school on Newdryve, you can also send a pupil a link to confirm each lesson in the app.',
        },
      ],
    },
    {
      id: 'pricing',
      title: 'Prices and lessons',
      items: [
        {
          q: 'Who sets my prices?',
          a: 'You do. Set an hourly price between £5 and £1,000 and adjust the price of each lesson length. Newdryve never sets your prices or takes a percentage of them.',
        },
        {
          q: 'What lesson types can I offer?',
          a: 'Newdryve sets up your lesson types when we approve you, from 1 hour, 90 minutes and 2 hours. Get in touch if you want one added or one is missing.',
        },
        {
          q: 'Can I offer new learners a discount?',
          a: 'Yes, with an intro offer: the first 1 to 100 hours at a lower hourly price, once per learner. Newdryve takes nothing from it.',
        },
        {
          q: 'Can I sell blocks of lessons?',
          a: 'You can record a block of hours you have sold yourself, from 30 minutes to 1,000 hours. Lessons, including private ones, count down against it, and the hours never expire. You collect the money for a block you record; Newdryve never charges it. Learners can only buy an instructor’s block in the app where the instructor teaches for a school that sells blocks there.',
        },
        {
          q: 'A pupil has already paid me for hours. How do I add them?',
          a: 'Record them on the learner’s screen in the app, under Hours, or tell the WhatsApp assistant, for example “Omar paid £430 for 10 hours and has 6 left”. Record the whole block and how much is already used. Add the learner’s mobile and we text them a link. They need the Newdryve app to claim the hours, and you are told when they have. Lessons they book with you in the app then come off those hours and are not charged. They still need a card saved.',
        },
      ],
    },
    {
      id: 'diary',
      title: 'Diary and availability',
      items: [
        {
          q: 'Do learners book me directly?',
          a: 'They send a request for one of your free slots, and nothing is booked until you accept. You can accept up to 30 minutes before the start; after that the request lapses. Learners can book up to 90 days ahead.',
        },
        {
          q: 'How do I set my working hours?',
          a: 'Set hours for each day of the week in 15-minute steps. Learners only see slots inside your hours that are actually free.',
        },
        {
          q: 'Can I add regular breaks?',
          a: 'Yes, with routines: weekly repeating breaks such as lunch or the school run, up to 10 of them. Adding one does not move lessons already booked.',
        },
        {
          q: 'Can I block out time?',
          a: 'Yes, up to two years ahead. If the time you block covers booked lessons, the app asks before cancelling them, and learners are not charged.',
        },
        {
          q: 'How does travel time between lessons work?',
          a: 'Set a buffer between lessons, from 0 to 180 minutes, with different times for pick-ups in the same area or across areas. Learners only see slots that leave you time to get there.',
        },
        {
          q: 'What if I am ill?',
          a: 'Call in sick for today or any of the next 6 days. That day’s lessons are cancelled, learners are told and never charged. If you feel better, tap I’m better to reopen the day.',
        },
        {
          q: 'Can I see my lessons in Google, Apple or Outlook Calendar?',
          a: 'Yes. Calendar sync gives you a private link to add to your calendar app. It shows your lessons from 30 days ago to a year ahead and refreshes about every 15 minutes. It is one-way, so changes are made in Newdryve. Keep the link private; you can make a new one at any time, which stops the old one working.',
        },
        {
          q: 'Can I keep pupils who are not on Newdryve in my diary?',
          a: 'Yes, as private learners. Their lessons block your diary so nothing is double-booked, and you can record notes, skills and how they paid for your own records. Newdryve takes no payment for them. You can send each one a private link to a page with their lessons, hours left and progress.',
        },
        {
          q: 'Can I add a private lesson outside my working hours?',
          a: 'Yes, at any time of day. If it goes over time you have blocked out or something in your own calendar, you are asked first. It can never go over another lesson, a held time or a sick day. Learners still only see free times inside your working hours.',
        },
        {
          q: 'How do reschedule requests work?',
          a: 'A learner can ask to move a lesson up to 1 hour before it starts. Accept it up to 30 minutes before the original time, or decline with a reason and offer another time.',
        },
      ],
    },
    {
      id: 'cancellations',
      title: 'Cancellations and no-shows',
      items: [
        {
          q: 'Can I choose my cancellation policy?',
          a: 'Yes. Choose how much notice learners must give, 2, 6, 12, 24, 48 or 72 hours, and whether cancelling after that costs nothing, half or the full price. The default is 24 hours and half. Inside the last 30 minutes a learner always pays the full price. A change applies to new bookings; lessons already booked keep their policy.',
        },
        {
          q: 'Do cancellation fees come to me?',
          a: `Yes. The fee is charged to the learner’s saved card and paid into your Stripe account. Newdryve takes ${PRICING.commission}.`,
        },
        {
          q: 'What happens when I cancel a lesson?',
          a: 'It is always free for the learner, and you can add a reason. Cancelling inside the last 30 minutes is still allowed but is recorded as a late cancellation. You cannot cancel once the lesson has started.',
        },
        {
          q: 'What if a learner does not turn up?',
          a: 'Record a no-show. Ten minutes after the booked end of a lesson you have not started, the app asks whether the learner turned up. The learner is told straight away and charged the full lesson price 72 hours later, unless you forgive it.',
        },
        {
          q: 'Can I let a learner off a fee?',
          a: 'Yes. Forgive a late-cancellation or no-show fee, even in advance, with an optional note. You can also refund a cancellation fee you have already charged.',
        },
        {
          q: 'What is attendance proof, and do I have to use it?',
          a: 'At the start of a lesson the learner scans the QR code on your phone, or types the 6-digit code it shows, which changes every 5 minutes. It works offline and gives you a signed record that the lesson happened. It never stops you teaching: if the learner’s phone is not available you can start without it, and the lesson is marked unverified.',
        },
      ],
    },
    {
      id: 'payments',
      title: 'Getting paid',
      items: [
        {
          q: 'How do learners pay me?',
          a: 'At the end of each lesson, choose: charge the learner’s saved card, paid in cash, paid by bank transfer, or no charge with a reason. Card charges go through within about 15 minutes; cash and bank transfers are recorded, not charged.',
        },
        {
          q: 'How do payouts work?',
          a: 'Card payments go into your own Stripe account, which you connect in the app, and Stripe pays them out to your bank. You can see your balance and payouts, ask for a payout, and open your Stripe dashboard from the app. Payouts unlock once your membership is set up.',
        },
        {
          q: 'How do I take bank transfers?',
          a: 'Add your account name, sort code, account number and a reference in Settings, then choose paid by bank transfer at the end of the lesson.',
        },
        {
          q: 'What if a learner’s card is declined?',
          a: 'We try it up to three times. After that the app suggests taking cash or a bank transfer instead, and you can mark it settled. Until a lesson is paid, the learner cannot book new lessons.',
        },
        {
          q: 'Can I charge a card with no signal?',
          a: 'No, a card payment needs signal. Find signal, or take cash or a bank transfer; those are saved on your phone and sent when you are back online.',
        },
        {
          q: 'What if a lesson runs over or ends early?',
          a: 'The booked price is charged even if you finish early. If you run over, the first 5 minutes are free, then each minute is charged at the lesson’s rate. Anything more than 30 minutes over needs you to confirm it.',
        },
        {
          q: 'Who deals with card disputes?',
          a: 'You do, because payments are taken on your own Stripe account, so a chargeback is raised against it. The app tells you when a charge is disputed, and your statements show any Stripe dispute fees. You are responsible for your lesson payments, including card chargebacks.',
        },
      ],
    },
    {
      id: 'money',
      title: 'Earnings, expenses and tax',
      items: [
        {
          q: 'Can I see what I have earned?',
          a: 'Yes. Earnings show each month’s lesson takings, cancellation fees, Stripe’s actual fees, any disputes, your expenses and what you kept.',
        },
        {
          q: 'Do I get statements?',
          a: 'Yes, weekly, fortnightly or monthly (monthly unless you change it). Save or share them as PDF or CSV.',
        },
        {
          q: 'Can I send my figures to my accountant?',
          a: 'Yes. Export your statements as PDF or CSV, and your bookings as a CSV file, to send to your accountant.',
        },
        {
          q: 'How does receipt scanning work?',
          a: 'Take a photo of a receipt and Newdryve reads the amount, the shop, the date and the category (fuel, maintenance, insurance, training or other), and flags anything it is unsure of for you to check. It never makes up a total, and it does not decide what is tax-deductible.',
        },
        {
          q: 'Does Newdryve do my tax return?',
          a: 'No. It keeps your earnings and expenses together so your tax return, or your accountant, has what it needs.',
        },
      ],
    },
    {
      id: 'teaching',
      title: 'Teaching tools',
      items: [
        {
          q: 'How does progress tracking work?',
          a: 'Rate each skill the DVSA practical test covers on the DVSA’s five levels: introduced, helped, prompted, independent and reflection. A skill counts as signed off at independent. Your learner sees the same progress you do, and it stays with them if they change instructor.',
        },
        {
          q: 'Can I run mock tests?',
          a: 'Yes, on a DL25-style mock test sheet with driving, serious and dangerous faults. It marks a pass the same way the real test does: 15 or fewer driving faults and no serious or dangerous faults.',
        },
        {
          q: 'What is Road Board?',
          a: 'A drawing board for explaining road layouts. Start from a template (roundabouts, junctions, crossroads, dual carriageways, slip roads, parallel and bay parking, or a blank board), place cars, buses, lorries and cyclists, draw on it and play the movements back. Your learner sees the diagrams in their recap once the lesson is complete.',
        },
        {
          q: 'What if I lose signal during a lesson?',
          a: 'Notes, skills and lesson events are saved on your phone first and sent when you are back online, so nothing is lost. The app tells you when something is saved on the phone but not sent yet.',
        },
        {
          q: 'What are AI lesson summaries?',
          a: 'When a lesson is completed, Newdryve writes a short handover summary of the learner’s lessons, which you and the learner can read. It is useful when a learner changes instructor. AI summaries can be wrong, so treat them as a starting point.',
        },
        {
          q: 'How do I record a driving test result?',
          a: `Mark a learner test ready, then record their test date and whether they passed, with their faults and the examiner’s name if you have them. Learners are told when you mark them test ready and when they pass; a fail is never sent to them. Results cannot be deleted. To change a pass or fail, email admin@newdryve.com with a photo of the result.`,
        },
        {
          q: 'Can I let a learner know I am on my way or running late?',
          a: 'Yes. Tap On my way from 45 minutes before the lesson and the learner can follow your car on a map until pick-up. You can also send a running-late message with your new arrival time from 3 hours before the start.',
        },
      ],
    },
    {
      id: 'learners',
      title: 'Your learners',
      items: [
        {
          q: 'What can I see about a learner?',
          a: 'When a learner requests a lesson with you, you see their photo, first name, age, about me and their set-up answers, such as experience, confidence and gearbox. You never see their date of birth, email or saved places.',
        },
        {
          q: 'Who owns a learner’s progress?',
          a: 'The learner. Their progress is recorded against them, you see it as their instructor, and it goes with them if they change instructor.',
        },
        {
          q: 'Can I message learners?',
          a: 'Yes, any learner who has booked with you. Conversations stay in the app rather than in your texts.',
        },
        {
          q: 'Can I block a learner?',
          a: 'Yes. Upcoming lessons between you are cancelled free for the learner and you both get a cancellation notice; nothing either of you sees says blocked. Unblocking lifts the messaging block only.',
        },
        {
          q: 'Can I suggest a different pick-up point?',
          a: 'Yes, before or after you accept, within half a mile of where the learner asked. They can accept it or keep their original spot.',
        },
        {
          q: 'Who can review me?',
          a: 'Learners, after a completed lesson: 1 to 5 stars and an optional comment, once per lesson. Your average rating shows on your profile.',
        },
      ],
    },
    {
      id: 'whatsapp',
      title: 'Your diary on WhatsApp',
      items: [
        {
          q: 'What is Diary on WhatsApp?',
          a: 'An assistant that runs your diary from WhatsApp: accept lesson requests, get a morning list of the day’s lessons, see your week, block out time, call in sick, cancel a lesson, add a private lesson, record hours a learner has bought, say you are running late and record a test result. It can read times from a photo of a paper diary and answer questions from this page. It always asks yes or no before it changes anything. It appears in Settings when it is switched on for your account.',
        },
        {
          q: 'How do I link WhatsApp?',
          a: 'In Settings, Diary on WhatsApp, get a one-time code and send LINK and the code from your own WhatsApp within 15 minutes. Reply STOP at any time to unlink; requests then come back as texts and app notifications.',
        },
        {
          q: 'What can I type to the WhatsApp assistant?',
          a: 'Say it the way you would to a person: “block out Friday 2pm to 4pm”, “Jake cancelled tomorrow”, “what’s on Thursday”, “Omar paid £430 for 10 hours and has 6 left”. Type MENU for the options, RULES for what Newdryve charges, or FAQ for help. You can also just ask a question, like “how do payouts work?”.',
        },
        {
          q: 'How do I see my whole week on WhatsApp?',
          a: 'Type “my week” or “next week”. You get each day’s lessons, blocked and busy time, the gaps of an hour or more inside your working hours, and totals. Events from Google Calendar show as busy, without their names.',
        },
        {
          q: 'How do I add a private lesson from WhatsApp?',
          a: 'Type it, for example “add a lesson with Ann on Saturday at 7am for 90 minutes”. It can be outside your working hours. If it goes over your own busy time, the assistant tells you and asks before adding it. Add a new learner first with “add Ann Smith to my learners”.',
        },
        {
          q: 'How do I turn a pupil’s diary lessons into app bookings?',
          a: 'If you teach for a driving school on Newdryve, type “make app bookings for Omar”. The assistant finds his lessons in your diary and connected Google Calendar, shows the times and prices, and asks yes or no. You then get a message with a link per lesson to forward. He opens each one, adds a card and confirms, which books it and links his account to you. Lessons must be 1 hour, 90 minutes or 2 hours, and a length you offer.',
        },
        {
          q: 'How long does a pupil have to confirm a lesson I offered?',
          a: 'Up to 72 hours, or until an hour before the lesson if that is sooner. The time is held in your diary until then. If the link runs out, offer the lesson again.',
        },
        {
          q: 'What happens to the Google Calendar entry when a pupil confirms?',
          a: 'Nothing: Newdryve does not change or delete it. The lesson is booked in Newdryve as well, so tidy up the old entry yourself if you do not want both.',
        },
        {
          q: 'How do prepaid hours work with app bookings?',
          a: 'Record the hours first, then offer the lessons. The assistant tells you which lessons the hours cover and what is left. Those lessons come off the hours and the learner’s card is not charged, though they still need a card saved. A lesson the hours do not cover is charged to the card. To charge the card anyway, say so when you ask for the app bookings.',
        },
        {
          q: 'Can the WhatsApp assistant answer my questions?',
          a: 'Yes. Ask it in your own words and it replies with the answer from this page. If it cannot find one, email support@newdryve.com.',
        },
        {
          q: 'What does the WhatsApp assistant share?',
          a: 'Its messages include learners’ first names and pickup areas. Meta, which runs WhatsApp, and Anthropic, which runs the assistant, process the messages, and we keep them for 90 days.',
        },
      ],
    },
  ],
};

const SCHOOL_INSTRUCTORS: Draft = {
  id: 'school-instructors',
  title: 'for instructors at a driving school',
  nav: 'Instructors at a school',
  intro:
    'How Newdryve works when you teach for a driving school: what the school sets, what stays yours, how you are paid and what the school can see.',
  groups: [
    {
      id: 'joining',
      title: 'Joining your school',
      items: [
        {
          q: 'How do I join my driving school on Newdryve?',
          a: 'Ask the school for its 8-digit join code, then enter it in the app under Settings, Organisation. You are linked straight away. You still need your own approved Newdryve instructor account first.',
        },
        {
          q: 'Can I belong to more than one school?',
          a: 'No, one at a time. Entering another school’s code moves you to that school; the app asks first, and your old school is told. Your account and existing lessons stay.',
        },
        {
          q: 'How do I leave my school?',
          a: 'In Settings, Organisation. Leaving ends the school’s access to your bookings, availability, earnings, expenses and receipts straight away. Your Newdryve account and existing lessons stay.',
        },
        {
          q: 'What if my school removes me?',
          a: 'You stay on Newdryve with your account and lessons, but you cannot use that school’s code again until you are invited back.',
        },
        {
          q: 'What happens to my lessons when I leave?',
          a: 'Your existing lessons stay booked with you. Lessons paid with the school’s prepaid hours go on the school’s list to reassign to another instructor.',
        },
      ],
    },
    {
      id: 'school-sets',
      title: 'What your school sets',
      items: [
        {
          q: 'Who sets my cancellation policy?',
          a: 'Your school, for all its instructors, from the same options an independent instructor has. The app shows it as set by your school; ask them if you want it changed. Lessons already booked keep the policy they were booked with.',
        },
        {
          q: 'Who sets my prices and working hours?',
          a: 'You do. Your prices, lesson types, working hours, time off and settings stay yours, and the school cannot change them.',
        },
        {
          q: 'Can my school run an intro offer on my lessons?',
          a: 'Yes. A school can offer new learners their first hours at a lower price. The discount comes off the lesson price you are paid and never raises it, and lessons booked from your own listing are not discounted. While you are in a school, you cannot run your own intro offer.',
        },
        {
          q: 'Who decides on lesson requests, me or the school?',
          a: 'The school chooses. Either requests come to you to accept, which is the default, or the school decides first: it can book a request with any free instructor, send it to one instructor to accept, or decline it. In that case you only see a request once the school has passed it to you.',
        },
        {
          q: 'Will learners see my name?',
          a: 'That is your choice. Where the school is listed, learners see the school; turn on Show me by name on the school’s listing if you also want to appear by name. It is off when you join, and you still get matched bookings either way.',
        },
        {
          q: 'Can I sell my own blocks of hours?',
          a: 'Yes, in two ways. If your school sells blocks in the app, your learners can buy the next block from you there by card, once they have had the school’s first block or if they were your pupil already. You can also record hours you sold outside the app. Either way the hours are for lessons with you only and never expire. Hours a learner has from the school are used first.',
        },
        {
          q: 'Who sets the price of the blocks I sell in the app?',
          a: 'The school’s price list does, by area, manual or automatic, and off-peak or peak. Every instructor at the school sells the same block at the same price, and the money goes to your own Stripe account. Your price for single lessons stays yours to set.',
        },
        {
          q: 'Why can my learner not see a block to buy from me?',
          a: 'Check that you take app bookings, appear by name on the school’s listing, can take card payments through Stripe, and teach the car they chose. The learner must also have had the school’s first block, or have been your pupil already, with their account linked to you by confirming a lesson you offered. Without that they still see pay as you go.',
        },
        {
          q: 'Will my existing pupils be sent through the school’s trial and first block?',
          a: 'Not once they are linked to you. Send them a link to confirm a lesson before they buy anything: from then on they skip the trial and the school’s own blocks and can buy yours. A learner who booked or bought through the school before being linked stays a school learner until they have had the school’s first block.',
        },
        {
          q: 'Can a learner get a refund on a block they bought from me?',
          a: 'You make refunds in your own Stripe account. A full refund also removes the hours from the learner. You cannot remove hours paid for in the app any other way.',
        },
      ],
    },
    {
      id: 'money',
      title: 'Money',
      items: [
        {
          q: 'Who pays me for my lessons?',
          a: 'Learners pay you, into your own Stripe account, and Newdryve takes 0%. The exception is what the school sells itself: a trial lesson, a new-learner offer sold through a school that takes payment in the app, or a block or package. The learner pays the school for those, and how you are paid for teaching them is between you and the school. Blocks your learners buy from you are paid to you.',
        },
        {
          q: 'Who pays my Newdryve membership?',
          a: `You do, at ${PRICING.monthlyWithPeriod}, unless your school pays for seats; the app then says your school pays for your membership while your seat is active.`,
        },
        {
          q: 'Does my school charge me a fee?',
          a: 'If it does, the terms are agreed between the school and Newdryve, for example a share of lessons from learners the school introduced or a weekly amount. Every Monday Newdryve works out what you owe for the week before and emails you an invoice with the school’s bank details. You pay the school by bank transfer; Newdryve never handles that money.',
        },
        {
          q: 'Are my private lessons included in school invoices?',
          a: 'No. Lessons with private learners who are not on Newdryve are never invoiced.',
        },
        {
          q: 'What about lessons paid with the school’s hours?',
          a: 'The learner bought those hours from the school. You collect nothing at the end of the lesson, and the learner’s hours count down.',
        },
        {
          q: 'Can I take a month off?',
          a: 'You or the school can pause your seat for one calendar month, and the school charges you nothing for that time. It ends by itself. If you have lessons booked in that month, the app asks you to confirm first.',
        },
      ],
    },
    {
      id: 'privacy',
      title: 'What your school can see',
      items: [
        {
          q: 'What can my school see?',
          a: 'While you are a member: your bookings, including learner names and pick-up addresses, your working hours and blocked time, your expenses and receipts, your recent Stripe payouts and total takings, your timesheets, and your late cancellations and sick days over the last 90 days.',
        },
        {
          q: 'What can my school not see?',
          a: 'Your lesson notes, your WhatsApp conversations with the diary assistant, and your private learners’ names (their lessons show as Private lesson). Your earnings, statements and exports screens are yours alone.',
        },
        {
          q: 'Can my school see my live location?',
          a: 'No. Your car’s position during a lesson is shared only with that lesson’s learner.',
        },
        {
          q: 'Does the school still see my data after I leave?',
          a: 'No. Its access ends the moment your membership does. Driving test results you filed while you were with the school stay with the school.',
        },
      ],
    },
    {
      id: 'day-to-day',
      title: 'Day to day',
      items: [
        {
          q: 'What happens when I call in sick?',
          a: 'You or your school can record a sick day. That day’s lessons are cancelled free for learners, and the school gets a list of colleagues who are free to cover. Nothing is booked for you.',
        },
        {
          q: 'Can I send learners a link to book me?',
          a: 'Where your school is listed, yes: share your invite link from Settings. It opens your school with you already picked, and lasts 30 days.',
        },
        {
          q: 'How do phone bookings reach me?',
          a: 'If your school takes bookings by phone, its staff hold a time in a free instructor’s diary and text the learner a link. The learner confirms it in the app, and it appears in your diary like any lesson.',
        },
        {
          q: 'Does the school show my pass rate?',
          a: 'No. A school can choose to show one combined pass rate for all its instructors, once it has at least 10 results in the last 12 months. Instructors in a school never have a public rate of their own.',
        },
      ],
    },
  ],
};

const SCHOOLS: Draft = {
  id: 'schools',
  title: 'for driving schools',
  nav: 'Driving schools',
  intro:
    'For school owners and office staff: getting set up, the school portal, fees and invoices, and what you can and cannot see.',
  groups: [
    {
      id: 'setup',
      title: 'Getting set up',
      items: [
        {
          q: 'How does a driving school join Newdryve?',
          a: `Email ${HELLO}. We set each school up by hand, agree its terms and create its portal logins.`,
        },
        {
          q: 'How do our instructors join?',
          a: 'Each instructor needs their own approved Newdryve account. They then enter your school’s 8-digit join code in the app and are linked straight away. We can give you a new code if yours gets out.',
        },
        {
          q: 'Where do we manage the school?',
          a: 'In the school portal at newdryve.com/organisations, in a web browser. Sign in with the admin email and password Newdryve gave you. If you look after more than one school, you choose which one after signing in.',
        },
        {
          q: 'Can our office staff use the app?',
          a: 'Admin logins are for the portal only; the app tells admins to use the portal. Where WhatsApp is switched on for your school, office staff can run the desk from WhatsApp: see The school desk on WhatsApp below.',
        },
        {
          q: 'How do we change our logo, colours or description?',
          a: `Send them to ${HELLO} and we will update your listing.`,
        },
      ],
    },
    {
      id: 'portal',
      title: 'Running your school',
      items: [
        {
          q: 'What can we do in the school portal?',
          a: 'See what each instructor is doing and when they are next free, every instructor’s day on one timeline, lesson requests, timesheets, learners, the packages you sell, test results and weekly invoices, and set your cancellation policy, intro offer and bank details.',
        },
        {
          q: 'Can we set one cancellation policy for everyone?',
          a: 'Yes. Choose a notice period of 2 to 72 hours and a late fee of nothing, half or the full price. It applies to all your instructors’ new bookings; their existing lessons keep their policy. Inside the last 30 minutes a learner always pays the full price.',
        },
        {
          q: 'Can we handle lesson requests ourselves?',
          a: 'Yes. Choose whether requests go straight to your instructors or to you first. If they come to you, book each one with any free instructor, send it to one instructor to accept, or decline it; the learner is told if you decline.',
        },
        {
          q: 'Can we run an intro offer?',
          a: 'Yes, one at a time: the first 1 to 100 hours at a lower hourly price for new learners. The discount comes off what your instructor is paid for those lessons, never from Newdryve.',
        },
        {
          q: 'Can we sell packages of lessons?',
          a: 'Yes, in two ways. You can take the payment yourself and record the package, and Newdryve never charges for a lesson paid with those hours. Or we can switch on selling in the app, where learners pay your school by card for a trial and a first block, or for a new-learner block instead of the trial. Both can only be used with your instructors. You can correct a learner’s hours, and lessons whose instructor has left go on a list for you to reassign.',
        },
        {
          q: 'How does selling blocks in the app work?',
          a: 'A new learner enters their postcode, sees your prices for their area and car, and pays your school by card for the trial lesson, or for a new-learner block instead if you sell one. After the trial they can buy your first block. Every lesson of a block is planned before they pay. Your office confirms or changes each of those lessons. After the first block, learners buy further blocks from their own instructor at your listed price. Email hello@newdryve.com to set up your areas and prices.',
        },
        {
          q: 'What happens when an instructor brings their own pupils?',
          a: 'A pupil whose account is linked to one of your instructors is not treated as new to the school. They are not offered your trial, first block or intro offer, and pay the instructor directly for lessons and blocks. A learner who booked or bought through your school before being linked stays yours for the trial and first block.',
        },
        {
          q: 'Can we list an instructor who does not want app bookings?',
          a: 'Yes. Email hello@newdryve.com and we will switch off app bookings for them. Learners then cannot find or book them through your listing, and their price is not shown, but your office can still book lessons for them.',
        },
        {
          q: 'What happens when one of our instructors is off sick?',
          a: 'You or the instructor can record a sick day. Their lessons that day are cancelled free for learners, and you get a list of colleagues free to cover each one. Nothing is rebooked automatically.',
        },
        {
          q: 'Can we take bookings over the phone?',
          a: 'Where WhatsApp is switched on for your school, office staff can find the earliest free time among your instructors from WhatsApp, hold it and text the caller a link. The caller confirms it in the app. A hold lasts up to 24 hours and ends 3 hours before the lesson.',
        },
        {
          q: 'Can we show our pass rate?',
          a: 'Yes, if you turn it on: one combined rate for the school, shown once you have at least 10 results in the last 12 months.',
        },
        {
          q: 'How do we remove an instructor or pause their seat?',
          a: 'From the portal. Removing an instructor ends your access to their data straight away, and they cannot use your code again until they are invited back: email hello@newdryve.com to arrange it. Pausing a seat lasts one calendar month and ends by itself.',
        },
      ],
    },
    {
      id: 'whatsapp-desk',
      title: 'The school desk on WhatsApp',
      items: [
        {
          q: 'What is the school desk on WhatsApp?',
          a: 'An assistant that lets your office staff run the desk from WhatsApp, as they would in the school portal: book a caller into the earliest free time, see who is waiting to confirm, see each instructor’s day and who is out now, find or add a learner, sell a package and check learners’ hours. Newdryve switches it on school by school.',
        },
        {
          q: 'Who can use the school desk on WhatsApp?',
          a: 'Operators: the people who answer your phone, added by your school admin on the Operators page of the school portal. Each operator links their own phone, and only ever sees your school. Admin logins use the portal rather than WhatsApp.',
        },
        {
          q: 'How does an operator link their WhatsApp?',
          a: 'Your admin adds them on the Operators page and gets a link to send them, or makes a New link for them later; it works once and lasts 7 days. An operator with a web password can also sign in at newdryve.com/organisations and choose Link WhatsApp in their account menu. Open the link (or scan the QR code) on the phone they will use for the school and send the message WhatsApp fills in. Then message MENU to start.',
        },
        {
          q: 'How do we book a caller from WhatsApp?',
          a: 'Choose New caller and answer a few questions: their name, mobile, the full address the lesson starts from (with the postcode) and what they have paid for. Then say when they want to start: tap ASAP for the earliest free times among your instructors, Next week, Pick a day or Later times, or just type it, like tomorrow, Friday, next week, next month or 18 Jan. You can book up to 90 days ahead. Pick one and say Yes: the time is held and you get a link to send the caller, who confirms it in the app. A hold lasts up to 24 hours and ends 3 hours before the lesson; if it runs out, the time is freed and you are told.',
        },
        {
          q: 'How long does a hold last?',
          a: 'Up to 24 hours, and never later than 3 hours before the lesson. If the caller has not confirmed by then, the time is freed and the operator who held it is told. Waiting to confirm shows every hold, and you can send the caller their link again from there.',
        },
        {
          q: 'How do operators add a learner?',
          a: 'Choose Add a learner and answer the questions: their name, mobile, pickup postcode and manual or automatic. They go on your school’s list and nothing is sent to them. You can then use Find a learner to book them a lesson or record a package for them.',
        },
        {
          q: 'Does the assistant change anything without asking?',
          a: 'No. Holding a time, letting one go and recording a package sale each ask Yes first, and a Yes counts only within 15 minutes. Adding a learner saves them when you answer the last question and sends them nothing. Sending a caller their link again is one tap.',
        },
        {
          q: 'Can operators sell packages from WhatsApp?',
          a: 'Yes. Choose Sell a package, pick the learner and the package, and the assistant shows its hours and price before asking Yes. Your school takes the payment itself; nothing is charged through Newdryve. The hours are used the next time the learner is booked. Voiding a package or correcting hours stays with admins in the portal.',
        },
        {
          q: 'What can operators see on WhatsApp?',
          a: 'Each instructor’s day, from 30 days back to 60 ahead, with Google Calendar time shown as busy; who is out now; every hold waiting to confirm at your school and who made it; your learners, their lessons and hours left; and the packages you sell. They never see your takings, invoices, reports or instructors’ notes.',
        },
        {
          q: 'Can operators see every hold, or only their own?',
          a: 'Every hold at your school. A colleague’s shows who held it, and any operator can send the caller their link again or let the time go.',
        },
        {
          q: 'What happens on WhatsApp when an instructor is off sick?',
          a: 'The operator who held one of that day’s times is told it was let go, and every linked operator gets the lessons the school lost with the colleagues free to cover each one. Nothing is rebooked automatically: you book cover as you would for any caller.',
        },
        {
          q: 'Can we type instead of tapping buttons?',
          a: 'Yes. Type MENU for the menu, or words like new caller, add a learner, sell a package, packages, hours, diary, out now or find. When booking, type when they want to start, like ASAP, tomorrow, next week, in 3 weeks or next month. Where buttons do not show, the options are numbered: reply with the number.',
        },
        {
          q: 'Can the school desk assistant answer questions?',
          a: 'Yes. Ask a question like “how long does a hold last?” and it replies with the answer from this page. Type FAQ for the link.',
        },
        {
          q: 'What happens to learners’ details on WhatsApp?',
          a: 'Messages show a learner’s name and only the last 3 digits of their mobile; the whole number stays with Newdryve. Meta, which runs WhatsApp, and Anthropic, which runs the assistant, process the messages, and we keep them for 90 days.',
        },
        {
          q: 'How do we stop an operator using WhatsApp?',
          a: 'Remove them on the Operators page: WhatsApp stops answering them as your school straight away, and any link they have not used stops working. An operator can also send STOP from their phone to unlink it.',
        },
      ],
    },
    {
      id: 'money',
      title: 'Fees and invoices',
      items: [
        {
          q: 'Do lesson payments come to the school?',
          a: 'Only for what your school sells itself. Where you sell in the app, the trial and a learner’s first block, or the new-learner block they bought instead, are paid by card into your school’s own Stripe account. Everything else, single lessons and later blocks, is paid to the instructor’s own Stripe account. Newdryve takes nothing from either.',
        },
        {
          q: 'How do our instructors pay us?',
          a: 'We agree your fee terms with you, for example a share of lessons from learners you introduced, a fixed amount per lesson or a weekly amount per instructor. Every Monday Newdryve works out what each instructor owes you for the week before and emails them an invoice with your bank details. They pay you by bank transfer and you mark it paid in the portal.',
        },
        {
          q: 'Can we change our fee terms?',
          a: `They are set by Newdryve, so the portal shows them read-only. Email ${HELLO} to change them.`,
        },
        {
          q: 'When are invoices not sent?',
          a: 'Until your bank details are saved, for weeks before your fee terms were set, for a week when an instructor’s seat was paused, and never for lessons with private learners. Once raised, an invoice’s figures do not change. You can raise any of the last 8 finished weeks, and print or save each invoice as a PDF.',
        },
        {
          q: 'Who pays for each instructor’s Newdryve membership?',
          a: `Each instructor pays their own ${PRICING.monthlyWithPeriod} unless we agree that your school pays for seats, in which case you cover your instructors’ memberships.`,
        },
      ],
    },
    {
      id: 'visibility',
      title: 'Learners and what you can see',
      items: [
        {
          q: 'How do learners find our school?',
          a: 'When your school is listed, it appears to learners as one listing marked Driving school, with your name, logo, price range, combined rating and cancellation policy. Learners can pick a named instructor or let you match them with a free one.',
        },
        {
          q: 'What can we see of our instructors’ work?',
          a: 'Their bookings, with learner names and pick-up addresses, their hours and blocked time, expenses and receipts, recent payouts and total takings, timesheets you can download as CSV, and late cancellations and sick days over the last 90 days.',
        },
        {
          q: 'Can we read instructors’ lesson notes?',
          a: 'No. Notes stay between the instructor and the learner. You also never see their WhatsApp conversations or the names of their private learners.',
        },
        {
          q: 'Can we see where our instructors are?',
          a: 'Not on a map. Live location is shared only between an instructor and that lesson’s learner. The portal shows what each instructor is doing and when they are next free.',
        },
      ],
    },
  ],
};

const ACCOUNT: Draft = {
  id: 'account',
  title: 'your account, privacy and the app',
  nav: 'Account and privacy',
  intro: 'Signing in, deleting your account, your data, notifications and getting help, for everyone.',
  groups: [
    {
      id: 'app',
      title: 'The app',
      items: [
        {
          q: 'Is Newdryve on iPhone and Android?',
          a: 'Yes. Newdryve is free on the App Store and Google Play.',
        },
        {
          q: 'Can I use Newdryve in a web browser?',
          a: 'Learners and instructors use the app. In a browser you can apply as an instructor, reset your password, open invite and tracker links, and driving schools use the school portal.',
        },
        {
          q: 'Does Newdryve work without signal?',
          a: 'Instructors’ lesson notes, skills, attendance proof and no-shows are saved on the phone and sent when it is back online. Booking, card payments and messages need a connection.',
        },
        {
          q: 'Does the app have a dark mode?',
          a: 'Yes. Choose System, Light or Dark.',
        },
        {
          q: 'What permissions does the app ask for, and why?',
          a: 'Location while you use the app, to find test centres near you, set pick-ups and share an instructor’s car position during a lesson; it is never tracked in the background. The camera, for your profile photo, receipts and attendance codes. Notifications, for lesson updates. On Android, instructors who use calendar sync are asked for calendar access, which only adds lessons to a Newdryve calendar.',
        },
        {
          q: 'I said no to a permission. How do I turn it back on?',
          a: 'In your phone’s settings, under Newdryve. The app tells you where to look, for example Settings, Newdryve, Location, While using the app on iPhone.',
        },
        {
          q: 'Is the app accessible?',
          a: 'We aim for WCAG 2.2 AA, with support for VoiceOver, TalkBack, large text and reduced motion, and status shown in words as well as colour. If something does not work for you, tell us.',
        },
        {
          q: 'What language is the app in?',
          a: 'English. Learners can still be matched with an instructor who speaks their language: learners choose from 38 languages, including Welsh, and instructors from 66, including British Sign Language.',
        },
      ],
    },
    {
      id: 'account',
      title: 'Your account',
      items: [
        {
          q: 'How can I sign in?',
          a: 'With your email and password. Depending on your phone, you can also use Sign in with Apple or Continue with Google. Instructors sign in once Newdryve has approved them.',
        },
        {
          q: 'I forgot my password. What do I do?',
          a: 'Tap Forgot your password? in the app. We email you a link that opens newdryve.com to choose a new password of at least 8 characters; then sign in again in the app.',
        },
        {
          q: 'Can I change my name, mobile or email?',
          a: `Change your name and mobile in Account, Personal details. To change your email, contact ${SUPPORT}.`,
        },
        {
          q: 'Can I be a learner and an instructor on one account?',
          a: 'No. Each account is one or the other. A learner who wants to teach has to delete their learner account, then apply as an instructor, with the same email if they like.',
        },
        {
          q: 'How do I delete my account?',
          a: `In the app: learners under Account, Delete account, and instructors in the Instructor account screen. If you cannot use the app, follow the steps at newdryve.com/delete-account or email ${SUPPORT}; we action email requests within 30 days.`,
        },
        {
          q: 'Does deleting my account cost anything?',
          a: 'Your upcoming lessons are cancelled as if you had cancelled them yourself, so any late-cancellation fees are taken from your saved card first. If you owe a fee, or a no-show fee is still pending, you need to settle it before you can delete. An instructor’s membership is cancelled with the account.',
        },
        {
          q: 'Does deleting the app delete my account?',
          a: 'No. Removing the app from your phone leaves your account as it is. Delete the account in the app first.',
        },
      ],
    },
    {
      id: 'privacy',
      title: 'Privacy and your data',
      items: [
        {
          q: 'Who can see my learner profile?',
          a: 'Only instructors you request a lesson from. They see your photo, first name, age (never your date of birth), about me and your set-up answers. They never see your email, phone number or saved places, and the public never sees your photo.',
        },
        {
          q: 'Who can see my location?',
          a: 'Only the learner and instructor of a lesson see the instructor’s car during that lesson. We keep only the latest position, never a route history, and delete it once the lesson is over. Driving schools and Newdryve staff do not see it on a map.',
        },
        {
          q: 'Do you sell my data or show ads?',
          a: 'No. Newdryve does not sell personal data, show third-party ads or track you across other apps.',
        },
        {
          q: 'Who processes my data for Newdryve?',
          a: 'Supabase (database, sign-in and storage), Railway (hosting), Stripe (payments and memberships), Expo (push notifications), Twilio (texts), Resend (emails), Meta (WhatsApp), Anthropic (the WhatsApp assistant and AI summaries) and OpenAI (receipt scanning, and AI summaries as a backup). The Privacy Policy has the details.',
        },
        {
          q: 'How long do you keep my data?',
          a: 'While your account is open. After that, accounting records are kept for up to 7 years, logs for up to a year and WhatsApp assistant messages for 90 days. Instructors’ ADI badge photos are deleted once their application is decided.',
        },
        {
          q: 'How do I get a copy of my data?',
          a: `Email ${SUPPORT}. You can ask to see, correct, delete or move your data, or object to how we use it, and you can complain to the Information Commissioner’s Office (ICO).`,
        },
        {
          q: 'Who is responsible for my data?',
          a: 'NEWDRYVE LTD, the company that runs Newdryve, is the data controller. The Privacy Policy at newdryve.com/privacy explains what we collect and why.',
        },
      ],
    },
    {
      id: 'notifications',
      title: 'Notifications',
      items: [
        {
          q: 'How do I control notifications?',
          a: 'In Account, Notification settings, turn push notifications and text messages on or off. New messages come as push notifications, never as texts.',
        },
        {
          q: 'Why do I still get texts with texts turned off?',
          a: 'Lesson changes and charges are always texted: cancellations, sick days, no-show and late-cancellation charges, refunds and failed payments. Texts only go to UK mobiles, and never more than 20 in any 24 hours.',
        },
        {
          q: 'Do you send emails?',
          a: 'For your account: sign-in codes and password resets. Instructors also get membership emails, and instructors at a school get weekly invoices. Lesson updates come by push notification or text.',
        },
        {
          q: 'Do message notifications show what was said?',
          a: 'No. They say who wrote to you, never what they wrote; open the app to read it.',
        },
      ],
    },
    {
      id: 'help',
      title: 'Help and the company',
      items: [
        {
          q: 'How do I contact Newdryve?',
          a: `Email ${SUPPORT}, or use Account, Help & support in the app. For anything else, including driving schools and partnerships, email ${HELLO}.`,
        },
        {
          q: 'The app showed me a code with an error. What is it?',
          a: `A support code for the lesson it is about. If the problem keeps happening, email ${SUPPORT} and quote it, so we can find the lesson quickly.`,
        },
        {
          q: 'How do I make a complaint?',
          a: `Email ${SUPPORT} with your account email, the booking it is about and what happened. We may ask for evidence, such as lesson records, before deciding.`,
        },
        {
          q: 'Is Newdryve a driving school?',
          a: 'No. Newdryve is a platform: lessons are given by independent driving instructors and driving schools, who are responsible for their teaching, car, licence and insurance.',
        },
        {
          q: 'Who runs Newdryve?',
          a: 'NEWDRYVE LTD, registered in England and Wales (company number 17234490), based in Norwich.',
        },
        {
          q: 'Is Newdryve an emergency service?',
          a: 'No. Live tracking and messages are not a safety or emergency service. If you are in danger, call 999.',
        },
      ],
    },
  ],
};

/* ------------------------------------------------------------------------ */

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[’'“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 9)
    .join('-');
}

/** Gives every question a stable, linkable id (/faq#<audience>-<question>), and refuses duplicates. */
function build(drafts: readonly Draft[]): FaqAudience[] {
  const seen = new Set<string>();
  return drafts.map((audience) => ({
    ...audience,
    groups: audience.groups.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        const id = `${audience.id}-${slugify(item.q)}`;
        if (seen.has(id)) throw new Error(`Duplicate FAQ id: ${id}`);
        seen.add(id);
        return { ...item, id };
      }),
    })),
  }));
}

export const FAQ_AUDIENCES: readonly FaqAudience[] = build([
  LEARNERS,
  LEARNING_TO_DRIVE,
  SOLO_INSTRUCTORS,
  SCHOOL_INSTRUCTORS,
  SCHOOLS,
  ACCOUNT,
]);

export const ALL_FAQ_ITEMS: readonly FaqItem[] = FAQ_AUDIENCES.flatMap((audience) =>
  audience.groups.flatMap((group) => group.items),
);

export const FAQ_COUNT = ALL_FAQ_ITEMS.length;
