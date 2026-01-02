import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM PERSON ORDER BY person_id DESC"
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching persons:", error);
        return NextResponse.json(
            { error: "Failed to fetch persons" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, surname, email } = body;

        if (!name || !surname) {
            return NextResponse.json(
                { error: "Name and surname are required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO PERSON (name, surname, email) VALUES (?, ?, ?)",
            [name, surname, email || null]
        );

        return NextResponse.json({
            person_id: result.insertId,
            name,
            surname,
            email,
        });
    } catch (error) {
        console.error("Error creating person:", error);
        return NextResponse.json(
            { error: "Failed to create person" },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Person ID is required" },
                { status: 400 }
            );
        }

        // Check if person is an author of any thesis
        const [authorCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM THESIS WHERE author_id = ?",
            [id]
        );
        if (authorCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This person is an author of one or more theses",
                },
                { status: 400 }
            );
        }

        // Check if person is a supervisor or co-supervisor of any thesis
        const [supervisionCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM SUPERVISION WHERE person_id = ?",
            [id]
        );
        if (supervisionCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This person is a supervisor or co-supervisor of one or more theses",
                },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM PERSON WHERE person_id = ?", [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting person:", error);
        return NextResponse.json(
            { error: "Failed to delete person" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { name, surname, email } = body;

        if (!id) {
            return NextResponse.json(
                { error: "Person ID is required" },
                { status: 400 }
            );
        }

        if (!name || !surname) {
            return NextResponse.json(
                { error: "Name and surname are required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE PERSON SET name = ?, surname = ?, email = ? WHERE person_id = ?",
            [name, surname, email || null, id]
        );

        return NextResponse.json({
            person_id: Number(id),
            name,
            surname,
            email,
        });
    } catch (error) {
        console.error("Error updating person:", error);
        return NextResponse.json(
            { error: "Failed to update person" },
            { status: 500 }
        );
    }
}
