type EsaProgram = {
  state: string;
  code: string;
  name: string;
  note: string;
  source: string;
  eligibility: "broad" | "specific";
  featured?: true;
};

// The guide covers selected state account programs with a documented home-education pathway.
export const esaPrograms: readonly EsaProgram[] = [
  {
    state: "Arizona",
    code: "AZ",
    name: "Empowerment Scholarship Account",
    note: "Arizona has a broad K–12 eligibility category, including education at home. Review residency and the ESA enrollment contract before applying.",
    source: "https://www.azed.gov/esa/eligibility-requirements",
    eligibility: "broad",
    featured: true,
  },
  {
    state: "Arkansas",
    code: "AR",
    name: "Educational Freedom Account",
    note: "The application includes a home-school pathway. Review the notice of intent and the current application rules.",
    source: "https://codeofarrules.arkansas.gov/Rules/Rule?chapterID=47&levelType=section&partID=725&sectionID=23660&subChapterID=58&subPartID=3857&titleID=6",
    eligibility: "broad",
    featured: true,
  },
  {
    state: "Florida",
    code: "FL",
    name: "Personalized Education Program",
    note: "PEP is a separate enrollment option from district-registered home education. It requires a student learning plan and annual assessment.",
    source: "https://www.fldoe.org/schools/school-choice/k-12-scholarship-programs/ftc/pep-faqs.stml",
    eligibility: "broad",
    featured: true,
  },
  {
    state: "Utah",
    code: "UT",
    name: "Utah Fits All Scholarship",
    note: "The program includes home-based K–12 students. The state board directs families to the current administrator for eligibility, funding and expense rules.",
    source: "https://schools.utah.gov/utahfitsallscholarship",
    eligibility: "broad",
    featured: true,
  },
  {
    state: "West Virginia",
    code: "WV",
    name: "Hope Scholarship",
    note: "Expanded eligibility starting in 2026–27 includes students already learning at home. Check the academic reporting rules for the home instruction pathway.",
    source: "https://hopescholarshipwv.com/Portals/HopeScholarship/content/Documents/Hope%20Parent%20Handbook.pdf#page=5",
    eligibility: "broad",
    featured: true,
  },
  {
    state: "Alabama",
    code: "AL",
    name: "CHOOSE Act education savings accounts",
    note: "The program has a home education category for individual and group programs. Award limits and priority rules are published by the Department of Revenue.",
    source: "https://www.revenue.alabama.gov/tax-policy/the-choose-act/",
    eligibility: "broad",
  },
  {
    state: "Georgia",
    code: "GA",
    name: "Georgia Promise Scholarship",
    note: "Home study is an option for eligible families. Prior public school enrollment or entry into kindergarten and attendance-zone rules affect eligibility.",
    source: "https://mygeorgiapromise.org/eligibility/",
    eligibility: "specific",
  },
  {
    state: "Indiana",
    code: "IN",
    name: "Indiana Education Scholarship Account",
    note: "Some students who learn at home qualify under the program’s disability and income criteria. Indiana distinguishes ESA home education from traditional homeschooling.",
    source: "https://www.in.gov/tos/inesa/esa-program-information",
    eligibility: "specific",
  },
  {
    state: "Missouri",
    code: "MO",
    name: "MOScholars",
    note: "The program includes eligible Family Paced Education schools. Families should confirm the student’s eligibility and the requirements of an Educational Assistance Organization.",
    source: "https://www.treasurer.mo.gov/MOScholars/Schools",
    eligibility: "specific",
  },
  {
    state: "New Hampshire",
    code: "NH",
    name: "Education Freedom Accounts",
    note: "Eligible resident students can use accounts for approved education expenses outside full-time public school. Review priority rules and participating providers.",
    source: "https://nh.scholarshipfund.org/apply/nh-education-freedom-accounts/",
    eligibility: "broad",
  },
  {
    state: "North Carolina",
    code: "NC",
    name: "Education Student Accounts (ESA+)",
    note: "The program serves eligible students with disabilities. A dedicated home-school guide covers registration, approved providers and allowable expenses.",
    source: "https://k12.ncseaa.edu/the-education-student-accounts/current-families/home-school-families/",
    eligibility: "specific",
  },
  {
    state: "Tennessee",
    code: "TN",
    name: "Individualized Education Account",
    note: "Eligible K–12 students with qualifying disabilities can use the program for independent or umbrella home schooling. Review the program’s other eligibility rules and application window.",
    source: "https://www.tn.gov/education/iea.html",
    eligibility: "specific",
  },
  {
    state: "Texas",
    code: "TX",
    name: "Texas Education Freedom Accounts",
    note: "The Comptroller publishes instructions for homeschool applicants. Check the current application window, award tiers and eligible types of spending.",
    source: "https://educationfreedom.texas.gov/families/",
    eligibility: "broad",
  },
  {
    state: "Wyoming",
    code: "WY",
    name: "Steamboat Legacy Scholarship",
    note: "The Department of Education publishes application, curriculum and reimbursement rules. Check its current status page before making plans.",
    source: "https://edu.wyoming.gov/parents/education-savings-accounts/",
    eligibility: "broad",
  },
];
