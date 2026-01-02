import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM UNIVERSITY ORDER BY university_id DESC"
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching universities:", error);
        return NextResponse.json(
            { error: "Failed to fetch universities" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { university_name } = body;

        if (!university_name) {
            return NextResponse.json(
                { error: "University name is required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO UNIVERSITY (university_name) VALUES (?)",
            [university_name]
        );

        return NextResponse.json({
            university_id: result.insertId,
            university_name,
        });
    } catch (error) {
        console.error("Error creating university:", error);
        return NextResponse.json(
            { error: "Failed to create university" },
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
                { error: "University ID is required" },
                { status: 400 }
            );
        }

        // Check if university has any institutes
        const [instituteCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM INSTITUTE WHERE university_id = ?",
            [id]
        );
        if (instituteCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This university has one or more institutes. Delete the institutes first.",
                },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM UNIVERSITY WHERE university_id = ?", [
            id,
        ]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting university:", error);
        return NextResponse.json(
            { error: "Failed to delete university" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { university_name } = body;

        if (!id) {
            return NextResponse.json(
                { error: "University ID is required" },
                { status: 400 }
            );
        }

        if (!university_name) {
            return NextResponse.json(
                { error: "University name is required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE UNIVERSITY SET university_name = ? WHERE university_id = ?",
            [university_name, id]
        );

        return NextResponse.json({
            university_id: Number(id),
            university_name,
        });
    } catch (error) {
        console.error("Error updating university:", error);
        return NextResponse.json(
            { error: "Failed to update university" },
            { status: 500 }
        );
    }
}
