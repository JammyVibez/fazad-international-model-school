-- FAZAD International Model School — seed data
-- Run supabase/schema.sql first, then run this file in the Supabase SQL Editor.
-- Safe to re-run: existing rows with the same id are updated.

insert into public.site_content (id, data)
values ('main', $fazad_json${
  "school": {
    "name": "FAZAD International Model School",
    "shortName": "FAZAD Int'l Model School",
    "motto": "Excellence Through Quality Education",
    "tagline": "Building Bright Minds. Shaping Tomorrow's Leaders.",
    "locationLine": "Sanaje/Tunga-Makama, Tafa LGA, Niger State",
    "footerDescription": "A caring Nigerian school where academic excellence, strong moral values and confident character grow together.",
    "logoUrl": "/logo.png"
  },
  "hero": {
    "eyebrow": "Excellence Through Quality Education",
    "titleLine1": "Building Bright Minds.",
    "titleLine2": "Shaping Tomorrow's Leaders.",
    "description": "At FAZAD INTERNATIONAL MODEL SCHOOL, we are committed to nurturing intellectual excellence, strong moral values and the confidence every child needs to succeed.",
    "primaryCta": "Explore Our School",
    "secondaryCta": "Apply for Admission",
    "image": "/images/hero-students.webp",
    "imageCaption": "Illustrative photograph",
    "highlights": [
      "Nursery to Senior Secondary",
      "Tafa LGA, Niger State",
      "Admissions Open"
    ]
  },
  "welcome": {
    "eyebrow": "Welcome",
    "title": "Welcome to FAZAD INTERNATIONAL MODEL SCHOOL",
    "paragraphs": [
      "FAZAD International Model School is an institution committed to academic excellence, character development and discipline. We provide a warm, purposeful learning environment where every child is known, encouraged and challenged to give their best.",
      "From our early years classrooms to our senior secondary school, we combine a strong Nigerian curriculum with modern teaching methods. Our pupils learn to think clearly, communicate confidently and act with integrity.",
      "We believe education is a partnership between the school, the family and the community. Together, we prepare children not only for examinations, but for a successful and meaningful life."
    ],
    "imageMain": "/images/campus.webp",
    "imageSecondary": "/images/classroom.webp",
    "badgeTitle": "Our Promise",
    "badgeText": "Excellence Through Quality Education",
    "signatureName": "The School Management",
    "signatureRole": "FAZAD International Model School"
  },
  "why": {
    "eyebrow": "Why Choose Us",
    "title": "An education that shapes the whole child",
    "intro": "Families choose FAZAD International Model School for our commitment to high standards, caring teachers and a learning community built on respect.",
    "items": [
      {
        "title": "Academic Excellence",
        "description": "A well-planned curriculum, regular assessment and targeted support help every learner achieve strong results and lasting confidence."
      },
      {
        "title": "Qualified & Dedicated Teachers",
        "description": "Our teachers are skilled, patient and committed to knowing each child. They bring lessons to life and inspire a genuine love for learning."
      },
      {
        "title": "Moral & Character Development",
        "description": "Discipline, honesty, respect and responsibility are taught and practised daily, shaping children of strong character."
      },
      {
        "title": "Conducive Learning Environment",
        "description": "Bright classrooms, a clean campus and a calm, safe atmosphere help children feel secure and ready to learn."
      },
      {
        "title": "Modern Teaching Methods",
        "description": "Learner-centred lessons, practical activities and thoughtful use of technology make learning active and relevant."
      },
      {
        "title": "Holistic Child Development",
        "description": "Academics, sports, creative arts, leadership and culture are balanced so every child grows in mind, body and heart."
      }
    ]
  },
  "levels": {
    "eyebrow": "Our Academic Levels",
    "title": "From first steps to future-ready graduates",
    "intro": "From early learning to advanced studies, we provide quality education at every stage.",
    "items": [
      {
        "id": "nursery",
        "name": "Nursery Education",
        "tag": "Early Years",
        "description": "A strong foundation for lifelong learning through play, discovery, language and gentle guidance.",
        "image": "/images/nursery.webp",
        "link": "/academics#nursery"
      },
      {
        "id": "primary",
        "name": "Primary Education",
        "tag": "Basic Education",
        "description": "Building strong literacy, numeracy and problem-solving skills for a brighter future.",
        "image": "/images/primary.webp",
        "link": "/academics#primary"
      },
      {
        "id": "junior",
        "name": "Junior Secondary School",
        "tag": "JSS 1 – 3",
        "description": "Developing knowledge, confidence and independent study habits in a supportive setting.",
        "image": "/images/junior.webp",
        "link": "/academics#junior"
      },
      {
        "id": "senior",
        "name": "Senior Secondary School",
        "tag": "SSS 1 – 3",
        "description": "Preparing students for higher education, career choices and responsible leadership.",
        "image": "/images/senior.webp",
        "link": "/academics#senior"
      }
    ]
  },
  "stats": {
    "eyebrow": "Our School at a Glance",
    "title": "A legacy of excellence and a commitment to quality education",
    "intro": "Our school community continues to grow, with a clear focus on quality education at every level.",
    "note": "Official figures will be published here once confirmed by the school administration.",
    "items": [
      {
        "id": "years",
        "label": "Years of Academic Excellence",
        "value": "00",
        "suffix": "+",
        "note": "To be confirmed"
      },
      {
        "id": "teachers",
        "label": "Qualified Teachers",
        "value": "00",
        "suffix": "+",
        "note": "To be confirmed"
      },
      {
        "id": "students",
        "label": "Students Enrolled",
        "value": "000",
        "suffix": "+",
        "note": "To be confirmed"
      },
      {
        "id": "programmes",
        "label": "Academic Programmes",
        "value": "04",
        "suffix": "",
        "note": "Nursery to SSS"
      }
    ]
  },
  "management": {
    "eyebrow": "From the School Management",
    "title": "A word of welcome from our leadership",
    "quote": "Education is the key to a brighter future, and every child deserves the chance to shine.",
    "paragraphs": [
      "At FAZAD International Model School, we believe that education is the key to a brighter future. Our goal is to provide quality education in a disciplined and supportive environment where every child can thrive.",
      "We are committed to high academic standards, strong moral values and the all-round development of every learner. Our dedicated teachers work closely with parents to help each child discover and develop their God-given talents.",
      "Together, let us build a generation of responsible, confident and successful leaders.",
      "You are warmly welcome to join our school family."
    ],
    "name": "The School Management",
    "role": "FAZAD International Model School",
    "photo": "/images/management.webp",
    "photoNote": "Management portrait placeholder"
  },
  "galleryPreview": {
    "eyebrow": "School Life",
    "title": "Moments that make our school special",
    "intro": "A glimpse of learning, friendship, culture and celebration at FAZAD International Model School."
  },
  "news": {
    "eyebrow": "News & Announcements",
    "title": "What's happening at FAZAD",
    "intro": "Stay informed about school announcements, academic updates, events and important notices."
  },
  "cta": {
    "eyebrow": "Begin Your Journey",
    "title": "Give Your Child the Foundation for a Brighter Future.",
    "description": "Join a school community where your child is valued, challenged and prepared for success. Admissions enquiries are welcome at every level.",
    "buttonLabel": "Begin Your Admission Journey",
    "image": "/images/graduation.webp"
  },
  "contact": {
    "address": "Sanaje/Tunga-Makama, Tafa Local Government Area, Niger State, Nigeria.",
    "addressLines": [
      "Sanaje/Tunga-Makama",
      "Tafa Local Government Area",
      "Niger State, Nigeria"
    ],
    "phones": [
      "08086511682",
      "07084779894",
      "09077615013"
    ],
    "whatsapp": "2348086511682",
    "hours": [
      {
        "day": "Monday – Friday",
        "time": "7:30 AM – 4:00 PM"
      },
      {
        "day": "Saturday",
        "time": "9:00 AM – 1:00 PM (enquiries)"
      },
      {
        "day": "Sunday",
        "time": "Closed"
      }
    ],
    "mapQuery": "Tunga Sanaje, Tafa LGA, Niger State, Nigeria",
    "socials": {
      "facebook": "",
      "instagram": "",
      "x": "",
      "youtube": ""
    }
  },
  "admissions": {
    "statusText": "Admissions are open for the 2027/2028 academic session.",
    "intro": "We welcome applications from families who share our commitment to excellence, discipline and character. Our admissions team is here to guide you through every step of the journey.",
    "requirements": [
      "Completed admission enquiry form",
      "Birth certificate or declaration of age",
      "Recent passport photographs",
      "Previous school report card and transfer certificate (for transfers)",
      "Evidence of payment of the application fee"
    ],
    "process": [
      {
        "title": "Submit Your Enquiry",
        "description": "Complete the online admission enquiry form or visit the school office to collect a form."
      },
      {
        "title": "Visit & Assessment",
        "description": "Our admissions team will contact you to arrange a school visit and an age-appropriate assessment or interview."
      },
      {
        "title": "Receive an Offer",
        "description": "Successful applicants receive an admission offer with a list of requirements and next steps."
      },
      {
        "title": "Register & Resume",
        "description": "Complete registration, pay the required fees and join the FAZAD school family."
      }
    ],
    "classes": [
      "Creche / Pre-Nursery",
      "Nursery 1",
      "Nursery 2",
      "Primary 1",
      "Primary 2",
      "Primary 3",
      "Primary 4",
      "Primary 5",
      "Primary 6",
      "JSS 1",
      "JSS 2",
      "JSS 3",
      "SSS 1",
      "SSS 2",
      "SSS 3"
    ],
    "faqs": [
      {
        "question": "What ages do you admit?",
        "answer": "We admit children into our early years programme from age 2 and continue through Nursery, Primary and Secondary school. Placement is based on age and an assessment of the child's readiness."
      },
      {
        "question": "When can I apply?",
        "answer": "We accept enquiries throughout the year. Placement is subject to space in the requested class. Contact the school office for current availability."
      },
      {
        "question": "Do you accept transfer students?",
        "answer": "Yes. Transfer students are welcome. Please provide the previous school's report card and transfer certificate, and our team will guide you through placement."
      },
      {
        "question": "What documents are needed for admission?",
        "answer": "You will need the completed form, the child's birth certificate or age declaration, recent passport photographs, the previous school report (for transfers) and evidence of payment of the application fee."
      },
      {
        "question": "Is there an entrance assessment?",
        "answer": "Yes. Children applying to Primary and Secondary classes complete an age-appropriate assessment in literacy, numeracy and general reasoning. Early years applicants meet with the teacher."
      },
      {
        "question": "How will I know my application was received?",
        "answer": "You will see a confirmation on screen after submitting the online enquiry form. Our admissions team will contact you using the phone number or email address you provided."
      }
    ],
    "formNote": "Submitting this form is an admission enquiry, not a final offer. Our team will contact you within two working days."
  },
  "academics": {
    "intro": "Our academic programme is carefully designed to build knowledge, skills and character at every stage. Each level has clear goals and a caring approach that helps children progress with confidence.",
    "philosophy": "We combine the rigour of the Nigerian curriculum with modern, learner-centred teaching. Children learn through clear instruction, practical discovery, reflection and collaboration.",
    "details": [
      {
        "id": "nursery",
        "name": "Nursery Education",
        "ageRange": "Ages 2 – 5",
        "overview": "Our Nursery programme gives young children a happy, secure start to school. We build early language, number sense, motor skills and social confidence through play-based learning.",
        "approach": "Learning is hands-on and joyful. Teachers use stories, songs, sensory play, creative art and guided activities to help children explore their world and learn how to share, listen and follow simple routines.",
        "objectives": [
          "Develop early literacy and numeracy through play and conversation.",
          "Build fine and gross motor skills with practical, creative activities.",
          "Encourage curiosity, independence and a positive attitude to school.",
          "Teach kindness, sharing, patience and respect for others."
        ],
        "benefits": [
          "A smooth, confident transition into Primary school.",
          "Strong communication and listening skills.",
          "Early social and emotional maturity.",
          "A joyful first experience of learning."
        ],
        "subjects": [
          "Early Literacy",
          "Number Work",
          "Phonics",
          "Rhymes & Storytelling",
          "Creative Art",
          "Music & Movement",
          "Health Habits"
        ],
        "image": "/images/nursery.webp"
      },
      {
        "id": "primary",
        "name": "Primary Education",
        "ageRange": "Ages 6 – 11",
        "overview": "Our Primary programme builds firm foundations in literacy, numeracy and inquiry. We help pupils become confident readers, clear writers and thoughtful problem-solvers.",
        "approach": "Lessons are structured and engaging, with clear explanations, guided practice and independent work. Pupils learn through projects, discussion, practical activities and regular feedback.",
        "objectives": [
          "Establish strong reading, writing and mathematical skills.",
          "Develop inquiring minds through science and discovery.",
          "Build confidence in speaking, presenting and working in teams.",
          "Instil discipline, honesty and responsibility."
        ],
        "benefits": [
          "Excellent preparation for Junior Secondary school.",
          "Independent study habits and time management.",
          "Strong verbal and written communication.",
          "A growing sense of responsibility and service."
        ],
        "subjects": [
          "English Studies",
          "Mathematics",
          "Basic Science & Technology",
          "National Values",
          "Social Studies",
          "Creative Arts",
          "Physical & Health Education",
          "Computer Studies"
        ],
        "image": "/images/primary.webp"
      },
      {
        "id": "junior",
        "name": "Junior Secondary School",
        "ageRange": "JSS 1 – 3",
        "overview": "Our Junior Secondary programme broadens pupils' knowledge and helps them discover their strengths. We emphasise independent thinking, careful study and positive character.",
        "approach": "Subject specialists guide pupils through a broad curriculum with laboratory work, projects, debates and continuous assessment. Regular feedback helps every learner improve.",
        "objectives": [
          "Strengthen core academic skills across a broad curriculum.",
          "Develop scientific, analytical and creative thinking.",
          "Build confidence, self-discipline and effective study habits.",
          "Guide pupils toward suitable Senior Secondary pathways."
        ],
        "benefits": [
          "Smooth transition to Senior Secondary school.",
          "Strong preparation for national examinations.",
          "Greater independence and self-confidence.",
          "Clear awareness of personal talents and interests."
        ],
        "subjects": [
          "English Language",
          "Mathematics",
          "Basic Science",
          "Basic Technology",
          "Business Studies",
          "Social Studies",
          "Civic Education",
          "French",
          "Computer Studies",
          "Creative Arts"
        ],
        "image": "/images/junior.webp"
      },
      {
        "id": "senior",
        "name": "Senior Secondary School",
        "ageRange": "SSS 1 – 3",
        "overview": "Our Senior Secondary programme prepares students for external examinations, higher education and purposeful adult life. Students receive focused guidance in their chosen pathway.",
        "approach": "Teaching is rigorous and personalised. Students work with subject specialists, complete practical laboratories, take part in seminars and receive mentoring for examination success and career planning.",
        "objectives": [
          "Achieve strong results in WASSCE, NECO and JAMB examinations.",
          "Develop deep subject knowledge and critical reasoning.",
          "Prepare students for university, college and career pathways.",
          "Nurture leadership, integrity and service to community."
        ],
        "benefits": [
          "Confident, well-prepared examination candidates.",
          "Smooth transition into higher education.",
          "Strong research, presentation and problem-solving skills.",
          "Mature judgment and responsible leadership."
        ],
        "subjects": [
          "English Language",
          "Mathematics",
          "Civic Education",
          "Biology",
          "Chemistry",
          "Physics",
          "Agricultural Science",
          "Economics",
          "Government",
          "Literature-in-English",
          "Financial Accounting",
          "ICT"
        ],
        "image": "/images/senior.webp"
      }
    ]
  },
  "about": {
    "introTitle": "A school built on purpose, excellence and character.",
    "paragraphs": [
      "FAZAD International Model School is a co-educational Nigerian school located at Sanaje/Tunga-Makama in Tafa Local Government Area of Niger State. We provide quality education from Nursery through Senior Secondary school in a calm, disciplined and welcoming environment.",
      "Our name reflects our mission: to be a model of educational excellence. We combine a strong academic programme with moral instruction, personal mentoring and a wide range of co-curricular opportunities.",
      "Every child who joins our school becomes part of a caring community. Our teachers, parents and management work as partners to help each learner grow in knowledge, confidence and character."
    ],
    "vision": "To be a leading model school in Nigeria, recognised for academic excellence, strong moral values and graduates who make a positive difference in their communities and the world.",
    "mission": "To provide quality education and strong character formation in a supportive environment, empowering every child with the knowledge, skills and values needed to succeed and to serve.",
    "coreValues": [
      {
        "title": "Excellence",
        "description": "We pursue high standards in teaching, learning and personal effort."
      },
      {
        "title": "Integrity",
        "description": "We act honestly, keep our word and take responsibility for our actions."
      },
      {
        "title": "Discipline",
        "description": "We practise self-control, punctuality, order and respect for rules."
      },
      {
        "title": "Respect",
        "description": "We value every person, celebrate our differences and treat others with dignity."
      },
      {
        "title": "Service",
        "description": "We use our talents to help others and to improve our community."
      }
    ],
    "philosophyTitle": "Every child is uniquely gifted.",
    "philosophyIntro": "We believe education should develop the mind, shape the character and awaken a sense of purpose. Our approach balances academic rigour with creativity, service and care.",
    "pillars": [
      {
        "title": "Knowledge",
        "description": "A strong, broad curriculum that builds deep understanding and independent thought."
      },
      {
        "title": "Character",
        "description": "Moral instruction and daily practice that form habits of honesty, discipline and respect."
      },
      {
        "title": "Creativity",
        "description": "Opportunities in arts, music, science and technology that spark curiosity and innovation."
      },
      {
        "title": "Community",
        "description": "A culture of teamwork, service and respect for family, school and country."
      }
    ],
    "facilities": [
      {
        "title": "Modern Classrooms",
        "description": "Bright, well-ventilated classrooms designed for focused learning and interaction."
      },
      {
        "title": "Science Laboratories",
        "description": "Practical spaces where students investigate, test ideas and learn through experiment."
      },
      {
        "title": "ICT Centre",
        "description": "Guided access to computers that builds digital skills for modern learning and work."
      },
      {
        "title": "Library & Reading Room",
        "description": "A quiet, welcoming space that encourages reading, research and independent study."
      },
      {
        "title": "Sports & Recreation",
        "description": "Open grounds and organised games that build fitness, teamwork and healthy competition."
      },
      {
        "title": "Safe & Caring Campus",
        "description": "A clean, supervised environment where children feel secure and valued."
      }
    ],
    "facilitiesImage": "/images/campus.webp"
  },
  "footer": {
    "copyright": "© 2026 FAZAD International Model School. All Rights Reserved."
  }
}$fazad_json$::jsonb)
on conflict (id) do update set data = excluded.data, updated_at = now();

insert into public.gallery_items (id, title, category, image_url, description, sort_order, is_published) values
  ('g1', 'Reading Hour in the Library', 'Academic Activities', '/images/library.webp', 'Students developing a love for reading and research in our school library.', 1, true),
  ('g2', 'Hands-on Science Discovery', 'Academic Activities', '/images/junior.webp', 'Young scientists observing, testing and learning together in the laboratory.', 2, true),
  ('g3', 'University Preparation Circle', 'Academic Activities', '/images/senior.webp', 'Senior students building the confidence and study skills they need for the next stage.', 3, true),
  ('g4', 'A Community of Learners', 'School Events', '/images/hero-students.webp', 'Happy students on campus at the start of a new school day.', 4, true),
  ('g5', 'Inter-House Sports Festival', 'Sports', '/images/sports.webp', 'Teamwork, fitness and healthy competition on the school field.', 5, true),
  ('g6', 'Cultural Day Showcase', 'Cultural Activities', '/images/culture.webp', 'Celebrating the rich cultures and traditions of Nigeria through music and dance.', 6, true),
  ('g7', 'Graduation Day Joy', 'Celebrations', '/images/graduation.webp', 'Our graduating class celebrating years of hard work and new beginnings.', 7, true),
  ('g8', 'Curious Minds, Bright Futures', 'Classroom Activities', '/images/nursery.webp', 'Our youngest learners discovering the joy of learning through play.', 8, true),
  ('g9', 'Raising Our Hands to Learn', 'Classroom Activities', '/images/primary.webp', 'Eager pupils taking part in a lively lesson with their teacher.', 9, true),
  ('g10', 'Guided Learning in Class', 'Classroom Activities', '/images/classroom.webp', 'Personal attention that helps every learner make steady progress.', 10, true),
  ('g11', 'Prize Giving & Achievement', 'Celebrations', '/images/senior.webp', 'Recognising hard work, persistence and academic growth.', 11, true),
  ('g12', 'Welcome to Our Campus', 'School Events', '/images/campus.webp', 'A clean, calm and welcoming environment for learning.', 12, true)
on conflict (id) do update set
  title = excluded.title,
  category = excluded.category,
  image_url = excluded.image_url,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

insert into public.posts (id, title, slug, excerpt, content, category, image_url, event_date, is_published, is_featured) values
  ('p1', 'Admissions Open for the 2027/2028 Academic Session', 'admissions-open-2027-2028', 'Applications are now welcome for Nursery, Primary, Junior Secondary and Senior Secondary places.', 'FAZAD International Model School is pleased to announce that admissions are open for the 2027/2028 academic session.

We welcome enquiries from new and transfer families for Nursery, Primary, Junior Secondary and Senior Secondary classes. Our admissions team is available to guide you through every step, from your first visit to registration.

To begin, complete the online admission enquiry form on our Admissions page or visit the school office. Our team will contact you to arrange a school visit and an age-appropriate assessment.

Places are limited and offered subject to availability. We look forward to welcoming your family to the FAZAD community.', 'Announcement', '/images/campus.webp', null, true, true),
  ('p2', 'Second Term Resumption Notice', 'second-term-resumption-notice', 'All students are expected to resume for the second term on Monday, 4 January 2027.', 'Dear parents and guardians,

This is to remind you that the second term of the 2026/2027 academic session begins on Monday, 4 January 2027. Boarding students should arrive on Sunday, 3 January 2027, between 2:00 PM and 5:00 PM.

Day students should arrive before 7:45 AM on Monday. All students are expected to resume in full school uniform with the required books and materials for the term.

Please ensure that all school fees are paid before resumption. Parents who need to discuss payment arrangements may contact the school bursary.

We wish every student a productive and successful term.', 'Notice', '/images/primary.webp', '2027-01-04'::date, true, false),
  ('p3', 'Inter-House Sports Festival Returns This Term', 'inter-house-sports-festival-2027', 'Our houses are preparing for a day of athletics, teamwork and school spirit.', 'Our annual Inter-House Sports Festival is back. This term, students will compete in track and field events, football, relay races and traditional games.

Every house is preparing with energy and pride. Parents and guardians are warmly invited to join us on the school field for the final day of competition.

Further details on the date, time and dress code will be shared through the school office and class teachers. Let us cheer our young athletes on!', 'Event', '/images/sports.webp', '2027-02-12'::date, true, false),
  ('p4', 'Cultural Day: A Celebration of Our Heritage', 'cultural-day-celebration-of-heritage', 'Students showcased the beauty, colour and diversity of Nigerian culture.', 'Our Cultural Day was a vibrant celebration of the languages, food, music, dress and traditions that make Nigeria special.

Students performed traditional dances, shared folktales and displayed arts and crafts from different parts of the country. Parents and staff joined in the celebration, cheering every performance with pride.

We are grateful to our teachers, parents and students for making the day memorable. Events like these help our children understand and appreciate their heritage while building confidence and respect for others.', 'News', '/images/culture.webp', '2026-11-20'::date, true, false),
  ('p5', 'Reading Week Inspires a Love for Books', 'reading-week-inspires-love-for-books', 'A week of stories, reading challenges and creative writing across the school.', 'Our Reading Week encouraged every class to read more, share stories and celebrate the joy of books.

Activities included drop-everything-and-read sessions, story circles, book quizzes and a creative writing challenge. Our library was busy all week, and many students discovered new authors and subjects to explore.

Reading opens doors. We encourage parents to keep the habit alive at home by setting aside a short reading time each evening and talking with their children about what they have read.', 'Academic', '/images/library.webp', null, true, false),
  ('p6', 'Preparing Our Senior Students for Life Beyond School', 'preparing-senior-students-for-life-beyond-school', 'Career guidance, study skills and university preparation for our graduating class.', 'Our Senior Secondary students have taken part in a programme designed to prepare them for life after school.

Sessions covered study planning, examination techniques, university applications, communication and career exploration. Students also met with mentors who shared practical advice on choosing a path that fits their strengths and interests.

We are proud of our senior students and remain committed to helping them leave FAZAD with the results, confidence and character they need to succeed.', 'Academic', '/images/senior.webp', null, true, false)
on conflict (id) do update set
  title = excluded.title,
  slug = excluded.slug,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category = excluded.category,
  image_url = excluded.image_url,
  event_date = excluded.event_date,
  is_published = excluded.is_published,
  is_featured = excluded.is_featured;

-- School services: notices, e-learning, results, PINs and store products

insert into public.notices (id, title, content, target_audience, target_class, priority, is_published, published_at, expires_at) values
  ('n1', 'First Term Examination Timetable Released', 'The examination timetable for the first term is now available. Students should collect a copy from their class teacher and arrive at each examination hall fifteen minutes before the start time. All students must bring their own writing materials and school identification.', 'students', 'JSS 2A – SS 3', 'high', true, '2026-12-15'::date, '2027-03-31'::date),
  ('n2', 'PTA General Meeting', 'All parents and guardians are invited to the termly Parent-Teacher Association meeting in the school hall. The meeting will review the term, share academic progress and discuss plans for the coming session.', 'parents', '', 'high', true, '2026-12-10'::date, '2027-02-01'::date),
  ('n3', 'New Session Resumption', 'School resumes for the second term on Monday, 4 January 2027. Day students should arrive before 7:45 AM. Boarding students should report on Sunday, 3 January 2027 between 2:00 PM and 5:00 PM.', 'all', '', 'urgent', true, '2026-12-05'::date, '2027-02-01'::date),
  ('n4', 'Reading Challenge Certificates', 'Certificates for the Reading Week challenge are ready for collection from the school library. Well done to every student who completed their reading log.', 'all', '', 'medium', true, '2026-12-01'::date, '2027-01-31'::date)
on conflict (id) do update set
  title = excluded.title, content = excluded.content, target_audience = excluded.target_audience, target_class = excluded.target_class, priority = excluded.priority, is_published = excluded.is_published, published_at = excluded.published_at, expires_at = excluded.expires_at;

insert into public.learning_resources (id, title, description, type, url, subject, class_level) values
  ('r1', 'Mathematics Revision Notes — Fractions', 'Worked examples and practice questions on adding, subtracting and comparing fractions.', 'document', '/academics#junior', 'Mathematics', 'JSS 2A'),
  ('r2', 'Basic Science: The Human Digestive System', 'A short lesson video that explains each stage of digestion with simple diagrams.', 'video', '/academics#junior', 'Basic Science', 'JSS 2A'),
  ('r3', 'Reading Comprehension Practice', 'A printable worksheet with three short passages and questions for Primary 5 pupils.', 'worksheet', '/academics#primary', 'English Language', 'Primary 5'),
  ('r4', 'Online Safety Guide for Students', 'Simple rules for staying safe while learning online and using school devices.', 'link', '/about', 'Computer Studies', 'All Classes')
on conflict (id) do update set
  title = excluded.title, description = excluded.description, type = excluded.type, url = excluded.url, subject = excluded.subject, class_level = excluded.class_level;

insert into public.assignments (id, title, instructions, subject, class_level, due_date) values
  ('a1', 'Fractions Practice Exercise', 'Complete questions 1 to 10 on page 42 of the mathematics workbook. Show all working clearly and submit on the next school day.', 'Mathematics', 'JSS 2A', '2027-01-12'::date),
  ('a2', 'My Community Writing Task', 'Write a short essay of about 150 words describing one place in your community that you think is important. Use clear paragraphs and correct punctuation.', 'English Language', 'Primary 5', '2027-01-14'::date),
  ('a3', 'Plant Growth Observation', 'Keep a simple daily record of a bean seed planted in a small container. Note the date, height and any changes you observe over seven days.', 'Basic Science', 'JSS 2A', '2027-01-19'::date)
on conflict (id) do update set
  title = excluded.title, instructions = excluded.instructions, subject = excluded.subject, class_level = excluded.class_level, due_date = excluded.due_date;

insert into public.results (id, admission_number, student_name, class_level, subject, session, term, ca1, ca2, exam) values
  ('res1', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'English Language', '2026/2027', 'First Term', 17, 16, 52),
  ('res2', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'Mathematics', '2026/2027', 'First Term', 15, 14, 48),
  ('res3', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'Basic Science', '2026/2027', 'First Term', 16, 17, 50),
  ('res4', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'Social Studies', '2026/2027', 'First Term', 14, 15, 44),
  ('res5', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'Civic Education', '2026/2027', 'First Term', 18, 17, 55),
  ('res6', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', 'Computer Studies', '2026/2027', 'First Term', 16, 15, 47),
  ('res7', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'English Language', '2026/2027', 'First Term', 18, 17, 54),
  ('res8', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'Mathematics', '2026/2027', 'First Term', 16, 15, 49),
  ('res9', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'Basic Science', '2026/2027', 'First Term', 15, 16, 45),
  ('res10', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'Social Studies', '2026/2027', 'First Term', 16, 14, 43),
  ('res11', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'Civic Education', '2026/2027', 'First Term', 17, 16, 50),
  ('res12', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', 'Computer Studies', '2026/2027', 'First Term', 15, 16, 48),
  ('res13', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'English Language', '2026/2027', 'First Term', 14, 13, 41),
  ('res14', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'Mathematics', '2026/2027', 'First Term', 15, 15, 44),
  ('res15', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'Basic Science', '2026/2027', 'First Term', 13, 14, 38),
  ('res16', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'Social Studies', '2026/2027', 'First Term', 12, 13, 40),
  ('res17', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'Civic Education', '2026/2027', 'First Term', 14, 15, 46),
  ('res18', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', 'Computer Studies', '2026/2027', 'First Term', 13, 14, 42)
on conflict (id) do update set
  admission_number = excluded.admission_number, student_name = excluded.student_name, class_level = excluded.class_level, subject = excluded.subject, session = excluded.session, term = excluded.term, ca1 = excluded.ca1, ca2 = excluded.ca2, exam = excluded.exam;

insert into public.attendance (id, admission_number, student_name, class_level, date, status, marked_by, created_at) values
  ('att1', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', '2026-12-14'::date, 'present', 'Ngozi Eze', '2026-12-14T08:15:00.000Z'::timestamptz),
  ('att2', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', '2026-12-14'::date, 'present', 'Ngozi Eze', '2026-12-14T08:15:00.000Z'::timestamptz),
  ('att3', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', '2026-12-14'::date, 'present', 'Ngozi Eze', '2026-12-14T08:15:00.000Z'::timestamptz),
  ('att4', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', '2026-12-15'::date, 'present', 'Ngozi Eze', '2026-12-15T08:15:00.000Z'::timestamptz),
  ('att5', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', '2026-12-15'::date, 'present', 'Ngozi Eze', '2026-12-15T08:15:00.000Z'::timestamptz),
  ('att6', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', '2026-12-15'::date, 'absent', 'Ngozi Eze', '2026-12-15T08:15:00.000Z'::timestamptz),
  ('att7', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', '2026-12-16'::date, 'late', 'Ngozi Eze', '2026-12-16T08:15:00.000Z'::timestamptz),
  ('att8', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', '2026-12-16'::date, 'present', 'Ngozi Eze', '2026-12-16T08:15:00.000Z'::timestamptz),
  ('att9', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', '2026-12-16'::date, 'present', 'Ngozi Eze', '2026-12-16T08:15:00.000Z'::timestamptz),
  ('att10', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', '2026-12-17'::date, 'present', 'Ngozi Eze', '2026-12-17T08:15:00.000Z'::timestamptz),
  ('att11', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', '2026-12-17'::date, 'present', 'Ngozi Eze', '2026-12-17T08:15:00.000Z'::timestamptz),
  ('att12', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', '2026-12-17'::date, 'present', 'Ngozi Eze', '2026-12-17T08:15:00.000Z'::timestamptz),
  ('att13', 'FZ/2026/001', 'Chinedu Okafor', 'JSS 2A', '2026-12-18'::date, 'present', 'Ngozi Eze', '2026-12-18T08:15:00.000Z'::timestamptz),
  ('att14', 'FZ/2026/002', 'Aisha Mohammed', 'JSS 2A', '2026-12-18'::date, 'present', 'Ngozi Eze', '2026-12-18T08:15:00.000Z'::timestamptz),
  ('att15', 'FZ/2026/003', 'Emeka Adeyemi', 'JSS 2A', '2026-12-18'::date, 'late', 'Ngozi Eze', '2026-12-18T08:15:00.000Z'::timestamptz)
on conflict (id) do update set
  admission_number = excluded.admission_number, student_name = excluded.student_name, class_level = excluded.class_level, date = excluded.date, status = excluded.status, marked_by = excluded.marked_by;

insert into public.issued_pins (id, code, type, status, expires_at, student_email, order_id, used_at) values
  ('pin1', 'FZAD-RES-2026', 'result', 'active', '2027-12-31'::date, '', null, null),
  ('pin2', 'FZAD-ADM-2026', 'admission', 'active', '2027-12-31'::date, '', null, null),
  ('pin3', 'FZAD-RES-2025', 'result', 'used', '2026-12-31'::date, '', null, '2026-11-28T09:20:00.000Z'::timestamptz)
on conflict (id) do update set
  code = excluded.code, type = excluded.type, status = excluded.status, expires_at = excluded.expires_at, student_email = excluded.student_email, order_id = excluded.order_id, used_at = excluded.used_at;

insert into public.products (id, name, description, category, price, stock, image_url, is_active) values
  ('prod1', 'School Uniform Set (Junior)', 'Complete junior secondary uniform set: shirt, trousers and school tie.', 'Uniforms', 12500, 40, '', true),
  ('prod2', 'Primary Mathematics Workbook', 'Termly mathematics workbook with worked examples and practice exercises.', 'Books', 3200, 75, '', true),
  ('prod3', 'School Backpack', 'Durable navy school backpack with the FAZAD crest and padded straps.', 'Accessories', 8500, 30, '', true),
  ('prod4', 'Exercise Book Pack (10)', 'Pack of ten ruled exercise books suitable for all classes.', 'Stationery', 2800, 120, '', true)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, category = excluded.category, price = excluded.price, stock = excluded.stock, image_url = excluded.image_url, is_active = excluded.is_active;

insert into public.direct_messages (id, sender_id, sender_name, sender_role, recipient_id, recipient_name, subject, body, is_read, created_at) values
  ('dm5', 'demo-teacher', 'Ngozi Eze', 'teacher', 'demo-admin', 'Adaeze Okonkwo', 'JSS 2A attendance update', 'Good morning ma. The JSS 2A register for this week is complete. Please review it before the assembly announcement.', false, '2026-12-18T17:05:00.000Z'::timestamptz),
  ('dm1', 'demo-admin', 'Adaeze Okonkwo', 'admin', 'demo-teacher', 'Ngozi Eze', 'First Term report deadline', 'Please finish the JSS 2A score entries before Friday so the report cards can be reviewed and printed.', false, '2026-12-18T09:30:00.000Z'::timestamptz),
  ('dm2', 'demo-teacher', 'Ngozi Eze', 'teacher', 'demo-student', 'Chinedu Okafor', 'Mathematics revision', 'Remember to revise fractions before the next class. Bring your workbook and show all working.', false, '2026-12-18T11:10:00.000Z'::timestamptz),
  ('dm3', 'demo-student', 'Chinedu Okafor', 'student', 'demo-teacher', 'Ngozi Eze', 'Question on the fractions assignment', 'Good afternoon ma. Please explain question 7 on page 42 again in class.', false, '2026-12-18T16:45:00.000Z'::timestamptz),
  ('dm4', 'demo-admin', 'Adaeze Okonkwo', 'admin', 'demo-editor', 'Tunde Balogun', 'Website update for next term', 'Please add the new term dates and the PTA meeting notice to the website before Monday.', true, '2026-12-17T13:20:00.000Z'::timestamptz)
on conflict (id) do update set
  sender_name = excluded.sender_name, sender_role = excluded.sender_role, recipient_name = excluded.recipient_name, subject = excluded.subject, body = excluded.body, is_read = excluded.is_read;

-- Promote your first administrator after creating the user in Authentication > Users:
-- update public.profiles set role = 'admin' where email = 'your-admin@email.com';
-- Teacher account: update public.profiles set role = 'teacher', class_level = 'JSS 2A' where email = 'teacher@email.com';
-- Student account: update public.profiles set role = 'student', admission_number = 'FZ/2026/001', class_level = 'JSS 2A' where email = 'student@email.com';
