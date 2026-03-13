import sql from '../../../../lib/db';

// PUT /api/students/[id]/grades
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const { grades } = await request.json();
    if (!grades || !Array.isArray(grades)) {
      return Response.json({ error: 'grades array is required.' }, { status: 400 });
    }
    // score can be null (INC) or a number 1.0-5.0
    const updated = await Promise.all(
      grades.map((g) =>
        sql`
          UPDATE grades
          SET score = ${g.score}
          WHERE id = ${g.id} AND student_id = ${id}
          RETURNING id, subject, score
        `.then((rows) => rows[0])
      )
    );
    return Response.json({ success: true, grades: updated });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
