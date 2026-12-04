
import { NextResponse } from 'next/server';
import db from '../../lib/db';
import bcrypt from 'bcryptjs';

// GET: ดึงข้อมูลผู้ใช้ทั้งหมด
export async function GET() {
  try {
    const [rows] = await db.query(
      `SELECT id, firstname, fullname, lastname, username, status
       FROM tbl_users
       ORDER BY id DESC`
    );

    return NextResponse.json({
      status: 'ok',
      total: rows.length,
      data: rows,
    });
  } catch (err) {
    console.error('Database select error:', err);

    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}

// POST: เพิ่มข้อมูลผู้ใช้
export async function POST(req) {
  try {
    const body = await req.json();

    const {
      firstname,
      fullname,
      lastname,
      username,
      password,
      status = 'active',
    } = body;

    if (!firstname || !fullname || !lastname || !username || !password) {
      return NextResponse.json(
        { error: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    const [existing] = await db.query(
      'SELECT id FROM tbl_users WHERE username = ? LIMIT 1',
      [username.trim()]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานแล้ว' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `INSERT INTO tbl_users
       (firstname, fullname, lastname, username, password, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        firstname.trim(),
        fullname.trim(),
        lastname.trim(),
        username.trim(),
        hashedPassword,
        status.trim(),
      ]
    );

    return NextResponse.json(
      {
        status: 'ok',
        message: 'เพิ่มข้อมูลผู้ใช้สำเร็จ',
        id: result.insertId,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Database insert error:', err);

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
