export interface ResumptionCategory {
  title: string;
  items: { name: string; quantity: string; required: boolean; note?: string }[];
}

export interface ResumptionPack {
  stage: string;
  classLabel: string;
  sessionNote: string;
  reportingNote: string;
  categories: ResumptionCategory[];
}

export function getStageForClass(classLevel: string): 'pre-nursery' | 'nursery' | 'primary' | 'jss' | 'sss' {
  const c = (classLevel || '').toLowerCase();
  if (c.includes('pre')) return 'pre-nursery';
  if (c.includes('nur')) return 'nursery';
  if (c.includes('pri') || c.includes('pry')) return 'primary';
  if (c.includes('jss')) return 'jss';
  if (c.includes('ss')) return 'sss';
  return 'primary';
}

export function generateResumptionPack(classLevel: string): ResumptionPack {
  const stage = getStageForClass(classLevel);
  const label = classLevel || 'Primary 1';

  if (stage === 'pre-nursery') {
    return {
      stage: 'Early Years (Pre-Nursery / Crèche)',
      classLabel: label,
      sessionNote: 'Bring all items neatly labelled with the child’s full name.',
      reportingNote: 'Drop-off begins at 7:45 AM; morning assembly starts at 8:00 AM.',
      categories: [
        {
          title: 'Uniforms & Sportswear',
          items: [
            { name: 'School Uniform (Navy & Sky Blue)', quantity: '2 sets', required: true },
            { name: 'School Sportswear / PE Kit', quantity: '1 set', required: true },
            { name: 'Black Velcro Shoes & White Socks', quantity: '1 pair / 3 pairs', required: true },
            { name: 'School Cardigan (Navy Blue)', quantity: '1 piece', required: true },
          ],
        },
        {
          title: 'Learning Materials & Activity Books',
          items: [
            { name: 'Picture Tracing & Pre-Writing Workbook', quantity: '1 copy', required: true },
            { name: 'Alphabet & Numbers Flash Card Book', quantity: '1 copy', required: true },
            { name: 'Colouring & Shapes Activity Book', quantity: '1 copy', required: true },
            { name: 'Jumbo Non-Toxic Wax Crayons', quantity: '1 pack', required: true },
          ],
        },
        {
          title: 'Hygiene & Personal Comfort Items',
          items: [
            { name: 'Spare Set of Casual Home Clothes', quantity: '2 sets', required: true },
            { name: 'Wipes & Soft Tissue Pack', quantity: '2 packs', required: true },
            { name: 'Non-Spill Water Bottle (Labelled)', quantity: '1 piece', required: true },
            { name: 'Insulated Lunch Box & Small Napkin', quantity: '1 set', required: true },
            { name: 'Small Nap Mat / Blanket', quantity: '1 piece', required: false, note: 'Optional for full-day learners' },
          ],
        },
      ],
    };
  }

  if (stage === 'nursery') {
    return {
      stage: 'Early Years (Nursery)',
      classLabel: label,
      sessionNote: 'Ensure every textbook, notebook, and uniform is clearly labelled.',
      reportingNote: 'Learners should arrive before 7:50 AM for morning phonics and assembly.',
      categories: [
        {
          title: 'Uniforms & Sportswear',
          items: [
            { name: 'School Uniform (Navy & Sky Blue)', quantity: '2 sets', required: true },
            { name: 'School Sportswear & White Canvas', quantity: '1 set', required: true },
            { name: 'Black Polished Shoes & White Socks', quantity: '1 pair / 3 pairs', required: true },
            { name: 'School Bag (Water-Resistant)', quantity: '1 piece', required: true },
          ],
        },
        {
          title: 'Textbooks & Workbooks',
          items: [
            { name: 'Phonics & Jolly Reading Book', quantity: '1 copy', required: true },
            { name: 'Early Numeracy & Counting Workbook', quantity: '1 copy', required: true },
            { name: 'Handwriting Practice Book (2D)', quantity: '1 copy', required: true },
            { name: 'Social Habits & Basic Science Reader', quantity: '1 copy', required: true },
            { name: 'Drawing & Colouring Book', quantity: '2 copies', required: true },
          ],
        },
        {
          title: 'Stationery & Personal Items',
          items: [
            { name: '40-Leaf Exercise Books (2A, 2B, 2D)', quantity: '8 copies', required: true },
            { name: 'HB Pencils, Soft Eraser & Sharpener', quantity: '1 pack', required: true },
            { name: 'Crayons & Washable Poster Colours', quantity: '1 set', required: true },
            { name: 'Lunch Box, Water Bottle & Hand Towel', quantity: '1 set', required: true },
          ],
        },
      ],
    };
  }

  if (stage === 'primary') {
    return {
      stage: 'Basic Education (Primary School)',
      classLabel: label,
      sessionNote: 'Wrap all textbooks and notebooks cleanly with transparent nylon.',
      reportingNote: 'Morning assembly starts strictly at 7:45 AM every school day.',
      categories: [
        {
          title: 'Uniforms & Sportswear',
          items: [
            { name: 'Complete School Uniform', quantity: '2 sets', required: true },
            { name: 'School Sportswear / House Jersey', quantity: '1 set', required: true },
            { name: 'Black School Shoes & White Socks', quantity: '1 pair / 3 pairs', required: true },
            { name: 'White Canvas Sneakers (for PE Days)', quantity: '1 pair', required: true },
            { name: 'School Tie & Navy Cardigan', quantity: '1 each', required: true },
          ],
        },
        {
          title: 'Core Textbooks & Workbooks',
          items: [
            { name: 'New General / Progressive Mathematics', quantity: '1 copy', required: true },
            { name: 'Modular / Nigeria Primary English', quantity: '1 copy', required: true },
            { name: 'Basic Science & Technology Textbook', quantity: '1 copy', required: true },
            { name: 'Civic Education & Social Studies', quantity: '1 copy', required: true },
            { name: 'Quantitative & Verbal Reasoning', quantity: '1 each', required: true },
            { name: 'ICT / Computer Studies Workbook', quantity: '1 copy', required: true },
            { name: 'Children’s English Dictionary', quantity: '1 copy', required: true },
          ],
        },
        {
          title: 'Stationery & Learning Aids',
          items: [
            { name: '60-Leaf Exercise Books (Ruled & Higher Education)', quantity: '12 copies', required: true },
            { name: 'Graph / Drawing Book', quantity: '2 copies', required: true },
            { name: 'HB Pencils, Blue/Red Biros & 30cm Ruler', quantity: '1 pack', required: true },
            { name: 'Coloured Pencils, Eraser & Sharpener', quantity: '1 set', required: true },
            { name: 'Water Bottle & Insulated Lunch Box', quantity: '1 set', required: true },
          ],
        },
      ],
    };
  }

  if (stage === 'jss') {
    const isJss3 = label.includes('3');
    return {
      stage: isJss3 ? 'Junior Secondary — BECE Candidate Class' : 'Junior Secondary School (JSS)',
      classLabel: label,
      sessionNote: isJss3
        ? 'JSS 3 learners must also prepare for BECE registration with 2 white-background passport photos.'
        : 'All books and learning instruments must be brought during resumption week.',
      reportingNote: 'Daily assembly begins at 7:45 AM; full uniform inspection applies on Mondays.',
      categories: [
        {
          title: 'Uniforms & Sportswear',
          items: [
            { name: 'Complete Secondary School Uniform', quantity: '2 sets', required: true },
            { name: 'School Sportswear / House Jersey', quantity: '1 set', required: true },
            { name: 'Black Leather Shoes & White Socks', quantity: '1 pair / 3 pairs', required: true },
            { name: 'School Blazer / Cardigan & Tie', quantity: '1 each', required: true },
            { name: 'White Trainers for Sports', quantity: '1 pair', required: true },
          ],
        },
        {
          title: 'Core Textbooks',
          items: [
            { name: 'New General Mathematics (JSS Series)', quantity: '1 copy', required: true },
            { name: 'New Concept / Progressive English', quantity: '1 copy', required: true },
            { name: 'Basic Science & Basic Technology', quantity: '1 each', required: true },
            { name: 'Civic Education & Social Studies', quantity: '1 each', required: true },
            { name: 'Business Studies & Computer Studies', quantity: '1 each', required: true },
            { name: 'Oxford Advanced / Student Dictionary', quantity: '1 copy', required: true },
            ...(isJss3 ? [{ name: 'BECE Past Questions Compendium (Core Subjects)', quantity: '1 set', required: true }] : []),
          ],
        },
        {
          title: 'Stationery & Learning Instruments',
          items: [
            { name: '80-Leaf Higher Education Notebooks', quantity: '15 copies', required: true },
            { name: 'Mathematical Set (Oxford / Helix)', quantity: '1 set', required: true },
            { name: 'Graph Book & Technical Drawing Sheet Pack', quantity: '2 copies', required: true },
            { name: 'Blue, Black & Red Ballpoint Pens + Pencils', quantity: '1 pack', required: true },
            { name: 'Apron / Safety Coat (for Basic Tech & Lab)', quantity: '1 piece', required: false, note: 'Recommended' },
            { name: 'Clear ID Card Holder & Lanyard', quantity: '1 piece', required: true },
          ],
        },
      ],
    };
  }

  // SSS
  const isSs3 = label.includes('3');
  return {
    stage: isSs3 ? 'Senior Secondary — WAEC SSCE Candidate Class' : 'Senior Secondary School (SSS)',
    classLabel: label,
    sessionNote: isSs3
      ? 'SS 3 candidates must submit WAEC SSCE subject selections & white-background passport photos on the portal.'
      : 'Select department-specific elective textbooks (Science, Art, or Commercial) with your HOD.',
    reportingNote: 'Punctuality is mandatory: gates close for morning assembly at 7:45 AM.',
    categories: [
      {
        title: 'Uniforms & Sportswear',
        items: [
          { name: 'Complete Senior Secondary Uniform', quantity: '2 sets', required: true },
          { name: 'School Sportswear / House Jersey', quantity: '1 set', required: true },
          { name: 'Black Leather Shoes & White Socks', quantity: '1 pair / 3 pairs', required: true },
          { name: 'School Tie, Blazer / Cardigan', quantity: '1 each', required: true },
          { name: 'White Lab Coat (Science Students)', quantity: '1 piece', required: false, note: 'Required for Physics/Chemistry/Biology labs' },
        ],
      },
      {
        title: 'Core & Exam Textbooks',
        items: [
          { name: 'New General Mathematics (SSS Series)', quantity: '1 copy', required: true },
          { name: 'New Concept English Language (SSS)', quantity: '1 copy', required: true },
          { name: 'Civic Education & Data Processing / ICT', quantity: '1 each', required: true },
          { name: 'Track Textbooks (Science / Art / Commercial)', quantity: '5–6 copies', required: true, note: 'Confirm exact list with HOD' },
          { name: 'Four-Figure Mathematical Table', quantity: '1 copy', required: true },
          { name: 'Recommended Literature Texts', quantity: '1 set', required: true },
          ...(isSs3 ? [{ name: 'WAEC SSCE Past Questions Series (9 Subjects)', quantity: '1 set', required: true }] : []),
        ],
      },
      {
        title: 'Stationery & Exam Tools',
        items: [
          { name: '80-Leaf Higher Education Notebooks', quantity: '18 copies', required: true },
          { name: 'Scientific Calculator (Non-Programmable)', quantity: '1 unit', required: true },
          { name: 'Mathematical Set & 30cm Clear Ruler', quantity: '1 set', required: true },
          { name: 'Graph Book & Practical Lab Manuals', quantity: '3 copies', required: true },
          { name: 'Blue/Black Pens, HB Pencils & Eraser', quantity: '1 pack', required: true },
          { name: 'File Jacket for Continuous Assessment Scripts', quantity: '1 piece', required: true },
        ],
      },
    ],
  };
}

export const WAEC_SSCE_CORE = [
  'English Language',
  'Mathematics',
  'Civic Education',
  'Data Processing',
];

export const WAEC_SSCE_ELECTIVES = [
  'Physics',
  'Chemistry',
  'Biology',
  'Further Mathematics',
  'Agricultural Science',
  'Geography',
  'Economics',
  'Government',
  'Literature-in-English',
  'CRS',
  'IRS',
  'Financial Accounting',
  'Commerce',
  'Technical Drawing',
  'Visual Art',
  'French',
  'Yoruba',
  'Igbo',
  'Hausa',
];

export const BECE_CORE = [
  'English Studies',
  'Mathematics',
  'Basic Science & Technology',
  'National Values Education',
  'Pre-Vocational Studies',
  'Business Studies',
  'Computer Studies / ICT',
];

export const BECE_ELECTIVES = [
  'Cultural & Creative Arts',
  'CRS',
  'IRS',
  'French',
  'Yoruba',
  'Igbo',
  'Hausa',
  'History',
];
