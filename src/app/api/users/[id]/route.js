
import { NextResponse } from 'next/server';
import db from '../../../lib/db';
import bcrypt from 'bcryptjs';

// ตรวจสอบ ID
function validId(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}

// GET: ดึงข้อมูลสมาชิกตาม ID
export async function GET(req, { params }) {
  try {
    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { error: 'ID ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const [rows] = await db.query(
      `SELECT id, firstname, fullname, lastname, username, status
       FROM tbl_users
       WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลสมาชิก' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'ok',
      data: rows[0]
    });

  } catch (err) {
    console.error('GET error:', err);

    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}

// PUT: แก้ไขข้อมูลสมาชิกทั้งหมด
export async function PUT(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (!validId(id)) {
      return NextResponse.json(
        { error: 'ID ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const {
      firstname,
      fullname,
      lastname,
      username,
      password,
      status = 'active'
    } = body;

    if (
      typeof firstname !== 'string' || !firstname.trim() ||
      typeof fullname !== 'string' || !fullname.trim() ||
      typeof lastname !== 'string' || !lastname.trim() ||
      typeof username !== 'string' || !username.trim() ||
      typeof password !== 'string' || !password ||
      typeof status !== 'string' || !status.trim()
    ) {
      return NextResponse.json(
        { error: 'กรุณากรอกข้อมูลให้ครบถ้วนและถูกต้อง' },
        { status: 400 }
      );
    }

    const [users] = await db.query(
      'SELECT id FROM tbl_users WHERE id = ?',
      [id]
    );

    if (users.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลสมาชิก' },
        { status: 404 }
      );
    }

    const cleanUsername = username.trim();

    const [existing] = await db.query(
      'SELECT id FROM tbl_users WHERE username = ? AND id != ?',
      [cleanUsername, id]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานแล้ว' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      `UPDATE tbl_users
       SET firstname = ?, fullname = ?, lastname = ?,
           username = ?, password = ?, status = ?
       WHERE id = ?`,
      [
        firstname.trim(),
        fullname.trim(),
        lastname.trim(),
        cleanUsername,
        hashedPassword,
        status.trim(),
        id
      ]
    );

    return NextResponse.json({
      status: 'ok',
      message: 'แก้ไขข้อมูลสมาชิกสำเร็จ',
      id: Number(id)
    });

  } catch (err) {
    console.error('PUT error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'ข้อมูลซ้ำในระบบ' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}

// PATCH: แก้ไขข้อมูลสมาชิกบางส่วน
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (!validId(id)) {
      return NextResponse.json(
        { error: 'ID ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'รูปแบบข้อมูลไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const [users] = await db.query(
      'SELECT id FROM tbl_users WHERE id = ?',
      [id]
    );

    if (users.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลสมาชิก' },
        { status: 404 }
      );
    }

    const allowedFields = [
      'firstname',
      'fullname',
      'lastname',
      'username',
      'password',
      'status'
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        let value = body[field];

        if (typeof value !== 'string' || !value.trim()) {
          return NextResponse.json(
            { error: `ข้อมูล ${field} ไม่ถูกต้อง` },
            { status: 400 }
          );
        }

        if (field === 'password') {
          value = await bcrypt.hash(value, 10);
        } else {
          value = value.trim();
        }

        updates.push(`${field} = ?`);
        values.push(value);
      }
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'ไม่มีข้อมูลที่ต้องการแก้ไข' },
        { status: 400 }
      );
    }

    if (body.username !== undefined) {
      const [existing] = await db.query(
        'SELECT id FROM tbl_users WHERE username = ? AND id != ?',
        [body.username.trim(), id]
      );

      if (existing.length > 0) {
        return NextResponse.json(
          { error: 'Username นี้ถูกใช้งานแล้ว' },
          { status: 409 }
        );
      }
    }

    values.push(id);

    await db.query(
      `UPDATE tbl_users
       SET ${updates.join(', ')}
       WHERE id = ?`,
      values
    );

    return NextResponse.json({
      status: 'ok',
      message: 'แก้ไขข้อมูลสมาชิกสำเร็จ',
      id: Number(id)
    });

  } catch (err) {
    console.error('PATCH error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'ข้อมูลซ้ำในระบบ' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}

// DELETE: ลบข้อมูลสมาชิกตาม ID
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { error: 'ID ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const [result] = await db.query(
      'DELETE FROM tbl_users WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลสมาชิก' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'ok',
      message: 'ลบข้อมูลสมาชิกสำเร็จ',
      id: Number(id)
    });

  } catch (err) {
    console.error('DELETE error:', err);

    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}
