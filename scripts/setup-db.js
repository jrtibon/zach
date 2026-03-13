// scripts/setup-db.js
// Run once: npm run db:setup
const { neon } = require('@neondatabase/serverless');
require('dotenv').config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

const STUDENTS = [
  { name: 'John Rey Tibon',    code: '2024-00001', section: 'BSIT 3-B' },
  { name: 'Jhon Paul Balcena',      code: '2024-00002', section: 'BSIT 3-B' },
  { name: 'John Lloyd Jabagat',  code: '2024-00003', section: 'BSIT 3-B' },
  { name: 'Dale Paloma',       code: '2024-00004', section: 'BSIT 3-B' },
  { name: 'Patrecia Mae Lagutang',  code: '2024-00005', section: 'BSIT 3-B' },
  { name: 'Doane Marie Horlador',    code: '2024-00006', section: 'BSIT 3-B' },
];

const SUBJECTS = ['SIA 303', 'IAS 303', 'SA 302', 'IT Elec 4', 'IT Elec 5', 'Capstone 1'];

// PCC grades — null = INC (incomplete)
const SCORES = [
  [1.00, 1.00, 1.25, 1.50, 1.50, 1.25], // Doane    — Superior
  [1.75, 1.50, 2.00, 1.75, 1.50, 2.00], // Liza     — Good
  [5.00, 5.00, 5.00, 5.00, 5.00, 5.00], // Pedro    — Failed
  [1.00, 1.00, 1.25, 1.25, 1.00, 1.25], // Ana      — Excellent
  [2.50, 2.25, 2.75, 2.00, 2.50, 2.25], // Juan     — Satisfactory
  [1.00, 1.25, 1.50, 1.75, 1.00, 1.25], // Maria    — Excellent
];

async function setup() {
  console.log('🔧 Setting up Neon database (PCC Grading System)...\n');

  await sql`
    CREATE TABLE IF NOT EXISTS students (
      id           SERIAL PRIMARY KEY,
      name         TEXT   NOT NULL,
      student_code TEXT   UNIQUE NOT NULL,
      section      TEXT   NOT NULL DEFAULT ''
    )
  `;
  console.log('✅ Table "students" ready');

  await sql`
    CREATE TABLE IF NOT EXISTS grades (
      id         SERIAL  PRIMARY KEY,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      subject    TEXT    NOT NULL,
      score      NUMERIC(4,2)   -- NULL = INC (Incomplete)
    )
  `;
  console.log('✅ Table "grades" ready\n');

  for (let i = 0; i < STUDENTS.length; i++) {
    const { name, code, section } = STUDENTS[i];

    const rows = await sql`
      INSERT INTO students (name, student_code, section)
      VALUES (${name}, ${code}, ${section})
      ON CONFLICT (student_code) DO NOTHING
      RETURNING id
    `;

    if (rows.length === 0) { console.log(`⏭️  Skipped "${name}" — already exists`); continue; }

    const studentId = rows[0].id;
    for (let j = 0; j < SUBJECTS.length; j++) {
      const score = SCORES[i][j];
      await sql`
        INSERT INTO grades (student_id, subject, score)
        VALUES (${studentId}, ${SUBJECTS[j]}, ${score})
      `;
    }
    console.log(`✅ Added "${name}" (${code}) — Section: ${section}`);
  }

  console.log('\n🎉 Done! Run: npm run dev');
  process.exit(0);
}

setup().catch(err => {
  console.error('\n❌ Setup failed:', err.message);
  process.exit(1);
});
