import sql from '../../lib/db';

// GET /api/students
export async function GET() {
  try {
    const students = await sql`
      SELECT id, name, student_code, section
      FROM students
      ORDER BY id ASC
    `;
    const result = await Promise.all(
      students.map(async (s) => {
        const grades = await sql`
          SELECT id, subject, score
          FROM grades
          WHERE student_id = ${s.id}
          ORDER BY id ASC
        `;
        return { ...s, grades };
      })
    );
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/students
export async function POST(request) {
  try {
    const body = await request.json();
    const { name, student_code, section, grades } = body;
    if (!name || !student_code || !section) {
      return Response.json({ error: 'name, student_code, and section are required.' }, { status: 400 });
    }
    const existing = await sql`SELECT id FROM students WHERE student_code = ${student_code}`;
    if (existing.length > 0) {
      return Response.json({ error: 'Student ID already exists.' }, { status: 409 });
    }
    const [student] = await sql`
      INSERT INTO students (name, student_code, section)
      VALUES (${name}, ${student_code}, ${section})
      RETURNING id, name, student_code, section
    `;
    const insertedGrades = await Promise.all(
      (grades || []).map((g) =>
        sql`
          INSERT INTO grades (student_id, subject, score)
          VALUES (${student.id}, ${g.subject}, ${g.score})
          RETURNING id, subject, score
        `.then((rows) => rows[0])
      )
    );
    return Response.json({ ...student, grades: insertedGrades }, { status: 201 });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
