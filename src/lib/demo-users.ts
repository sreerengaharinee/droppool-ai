// Demo student accounts. Realistic names, majors and dorms so the app feels lived-in.
// The FIRST entry is the "you" account: the one the demo signs in as by default.
// To make the demo yours, change the first row (name / handle / major) and re-run `npm run db:reset`.

export interface DemoUser {
  name: string;
  major: string;
  year: "Freshman" | "Sophomore" | "Junior" | "Senior" | "Grad";
  residence: string;
}

export const ME: DemoUser = { name: "Sreerenga Harinee", major: "Computer Science", year: "Junior", residence: "West Dorm" };

export const DEMO_USERS: DemoUser[] = [
  ME,
  { name: "Maya Patel", major: "Biology", year: "Sophomore", residence: "Founders Hall" },
  { name: "Jordan Brooks", major: "Economics", year: "Senior", residence: "West Dorm" },
  { name: "Priya Raman", major: "Data Science", year: "Junior", residence: "Founders Hall" },
  { name: "Devon Carter", major: "Mechanical Engineering", year: "Freshman", residence: "North Commons" },
  { name: "Sofia Alvarez", major: "Nursing", year: "Senior", residence: "Off campus" },
  { name: "Marcus Johnson", major: "Business", year: "Sophomore", residence: "West Dorm" },
  { name: "Aiko Tanaka", major: "Architecture", year: "Grad", residence: "Off campus" },
  { name: "Theo Nguyen", major: "Computer Science", year: "Freshman", residence: "North Commons" },
  { name: "Zara Ahmed", major: "Public Health", year: "Junior", residence: "Founders Hall" },
  { name: "Luis Hernandez", major: "Civil Engineering", year: "Senior", residence: "Off campus" },
  { name: "Nina Kowalski", major: "Psychology", year: "Sophomore", residence: "West Dorm" },
  { name: "Omar Haddad", major: "Pre-Med", year: "Junior", residence: "North Commons" },
  { name: "Hannah Kim", major: "Graphic Design", year: "Senior", residence: "Founders Hall" },
  { name: "Kenji Watanabe", major: "Physics", year: "Grad", residence: "Off campus" },
  { name: "Elena Rossi", major: "Art History", year: "Junior", residence: "West Dorm" },
  { name: "Ravi Menon", major: "Electrical Engineering", year: "Sophomore", residence: "North Commons" },
  { name: "Chloe Dubois", major: "French & Linguistics", year: "Freshman", residence: "Founders Hall" },
  { name: "Isaiah Williams", major: "Journalism", year: "Senior", residence: "West Dorm" },
  { name: "Mei Lin", major: "Statistics", year: "Junior", residence: "Off campus" },
  { name: "Tariq Rahman", major: "Political Science", year: "Sophomore", residence: "North Commons" },
  { name: "Grace O'Connor", major: "Education", year: "Senior", residence: "Founders Hall" },
  { name: "Diego Morales", major: "Environmental Science", year: "Junior", residence: "West Dorm" },
  { name: "Fatima Khan", major: "Chemistry", year: "Grad", residence: "Off campus" },
  { name: "Noah Bennett", major: "History", year: "Freshman", residence: "North Commons" },
  { name: "Aaliyah Robinson", major: "Marketing", year: "Sophomore", residence: "Founders Hall" },
  { name: "Ethan Cho", major: "Computer Engineering", year: "Senior", residence: "West Dorm" },
  { name: "Isabella Moreno", major: "Music Performance", year: "Junior", residence: "North Commons" },
  { name: "Arjun Mehta", major: "Finance", year: "Senior", residence: "Off campus" },
  { name: "Olivia Schmidt", major: "Neuroscience", year: "Sophomore", residence: "Founders Hall" },
  { name: "Samir Nasser", major: "Accounting", year: "Junior", residence: "West Dorm" },
  { name: "Lily Chen", major: "Biochemistry", year: "Freshman", residence: "North Commons" },
  { name: "Caleb Foster", major: "Film Studies", year: "Senior", residence: "Off campus" },
  { name: "Anika Sharma", major: "Industrial Design", year: "Junior", residence: "Founders Hall" },
  { name: "Mateo Silva", major: "Sociology", year: "Sophomore", residence: "West Dorm" },
  { name: "Harper Lewis", major: "English", year: "Senior", residence: "North Commons" },
  { name: "Yuki Sato", major: "Math", year: "Grad", residence: "Off campus" },
  { name: "Amara Okafor", major: "Pharmacy", year: "Junior", residence: "Founders Hall" },
  { name: "Liam Gallagher", major: "Philosophy", year: "Freshman", residence: "West Dorm" },
  { name: "Camila Reyes", major: "Biomedical Engineering", year: "Sophomore", residence: "North Commons" },
  { name: "Jonas Becker", major: "Mechanical Engineering", year: "Senior", residence: "Off campus" },
  { name: "Bianca Torres", major: "Communications", year: "Junior", residence: "Founders Hall" },
  { name: "Dev Kapoor", major: "Information Systems", year: "Sophomore", residence: "West Dorm" },
  { name: "Ruth Abebe", major: "Global Health", year: "Senior", residence: "North Commons" },
  { name: "Quinn Murphy", major: "Theatre", year: "Freshman", residence: "Founders Hall" },
  { name: "Leila Haddad", major: "Law & Society", year: "Junior", residence: "Off campus" },
  { name: "Andre Dupont", major: "Kinesiology", year: "Sophomore", residence: "West Dorm" },
  { name: "Sana Qureshi", major: "Cognitive Science", year: "Grad", residence: "Off campus" },
  { name: "Wesley Park", major: "Urban Planning", year: "Senior", residence: "North Commons" },
  { name: "Tessa Lindgren", major: "Geology", year: "Junior", residence: "Founders Hall" },
  { name: "Rohan Desai", major: "Aerospace Engineering", year: "Freshman", residence: "North Commons" },
  { name: "Maribel Santos", major: "Social Work", year: "Senior", residence: "West Dorm" },
  { name: "Felix Andersson", major: "Robotics", year: "Grad", residence: "Off campus" },
  { name: "Naomi Fisher", major: "Anthropology", year: "Sophomore", residence: "Founders Hall" },
  { name: "Imani Clarke", major: "Public Policy", year: "Junior", residence: "West Dorm" },
  { name: "Victor Petrov", major: "Applied Math", year: "Senior", residence: "North Commons" },
  { name: "Hana Yamamoto", major: "Studio Art", year: "Freshman", residence: "Founders Hall" },
  { name: "Gabriel Costa", major: "Supply Chain", year: "Junior", residence: "Off campus" },
  { name: "Simone Baptiste", major: "Dance", year: "Sophomore", residence: "West Dorm" },
  { name: "Owen Hughes", major: "Astronomy", year: "Senior", residence: "North Commons" },
];

export const handleFor = (name: string): string =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
