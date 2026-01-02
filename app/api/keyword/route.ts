import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM KEYWORD ORDER BY keyword_id DESC"
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching keywords:", error);
        return NextResponse.json(
            { error: "Failed to fetch keywords" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { keyword_text } = body;

        if (!keyword_text) {
            return NextResponse.json(
                { error: "Keyword text is required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO KEYWORD (keyword_text) VALUES (?)",
            [keyword_text]
        );

        return NextResponse.json({
            keyword_id: result.insertId,
            keyword_text,
        });
    } catch (error) {
        console.error("Error creating keyword:", error);
        return NextResponse.json(
            { error: "Failed to create keyword" },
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
                { error: "Keyword ID is required" },
                { status: 400 }
            );
        }

        // Check if keyword is associated with any thesis
        const [keywordCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM THESIS_KEYWORD WHERE keyword_id = ?",
            [id]
        );
        if (keywordCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This keyword is associated with one or more theses",
                },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM KEYWORD WHERE keyword_id = ?", [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting keyword:", error);
        return NextResponse.json(
            { error: "Failed to delete keyword" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { keyword_text } = body;

        if (!id) {
            return NextResponse.json(
                { error: "Keyword ID is required" },
                { status: 400 }
            );
        }

        if (!keyword_text) {
            return NextResponse.json(
                { error: "Keyword text is required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE KEYWORD SET keyword_text = ? WHERE keyword_id = ?",
            [keyword_text, id]
        );

        return NextResponse.json({
            keyword_id: Number(id),
            keyword_text,
        });
    } catch (error) {
        console.error("Error updating keyword:", error);
        return NextResponse.json(
            { error: "Failed to update keyword" },
            { status: 500 }
        );
    }
}
