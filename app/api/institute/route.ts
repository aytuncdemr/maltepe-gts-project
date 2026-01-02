import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT i.*, u.university_name 
             FROM INSTITUTE i 
             JOIN UNIVERSITY u ON i.university_id = u.university_id 
             ORDER BY i.institute_id DESC`
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching institutes:", error);
        return NextResponse.json(
            { error: "Failed to fetch institutes" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { institute_name, university_id } = body;

        if (!institute_name || !university_id) {
            return NextResponse.json(
                { error: "Institute name and university ID are required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO INSTITUTE (institute_name, university_id) VALUES (?, ?)",
            [institute_name, university_id]
        );

        return NextResponse.json({
            institute_id: result.insertId,
            institute_name,
            university_id,
        });
    } catch (error) {
        console.error("Error creating institute:", error);
        return NextResponse.json(
            { error: "Failed to create institute" },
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
                { error: "Institute ID is required" },
                { status: 400 }
            );
        }

        // Check if institute is associated with any thesis
        const [thesisCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM THESIS WHERE institute_id = ?",
            [id]
        );
        if (thesisCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This institute is associated with one or more theses",
                },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM INSTITUTE WHERE institute_id = ?", [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting institute:", error);
        return NextResponse.json(
            { error: "Failed to delete institute" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { institute_name, university_id } = body;

        if (!id) {
            return NextResponse.json(
                { error: "Institute ID is required" },
                { status: 400 }
            );
        }

        if (!institute_name || !university_id) {
            return NextResponse.json(
                { error: "Institute name and university ID are required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE INSTITUTE SET institute_name = ?, university_id = ? WHERE institute_id = ?",
            [institute_name, university_id, id]
        );

        return NextResponse.json({
            institute_id: Number(id),
            institute_name,
            university_id,
        });
    } catch (error) {
        console.error("Error updating institute:", error);
        return NextResponse.json(
            { error: "Failed to update institute" },
            { status: 500 }
        );
    }
}
