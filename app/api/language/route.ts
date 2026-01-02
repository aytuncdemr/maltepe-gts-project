import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM LANGUAGE ORDER BY language_id DESC"
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching languages:", error);
        return NextResponse.json(
            { error: "Failed to fetch languages" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { language_name } = body;

        if (!language_name) {
            return NextResponse.json(
                { error: "Language name is required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO LANGUAGE (language_name) VALUES (?)",
            [language_name]
        );

        return NextResponse.json({
            language_id: result.insertId,
            language_name,
        });
    } catch (error) {
        console.error("Error creating language:", error);
        return NextResponse.json(
            { error: "Failed to create language" },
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
                { error: "Language ID is required" },
                { status: 400 }
            );
        }

        // Check if language is used by any thesis
        const [languageCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM THESIS WHERE language_id = ?",
            [id]
        );
        if (languageCheck[0].count > 0) {
            return NextResponse.json(
                {
                    error: "Cannot delete: This language is used by one or more theses",
                },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM LANGUAGE WHERE language_id = ?", [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting language:", error);
        return NextResponse.json(
            { error: "Failed to delete language" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { language_name } = body;

        if (!id) {
            return NextResponse.json(
                { error: "Language ID is required" },
                { status: 400 }
            );
        }

        if (!language_name) {
            return NextResponse.json(
                { error: "Language name is required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE LANGUAGE SET language_name = ? WHERE language_id = ?",
            [language_name, id]
        );

        return NextResponse.json({
            language_id: Number(id),
            language_name,
        });
    } catch (error) {
        console.error("Error updating language:", error);
        return NextResponse.json(
            { error: "Failed to update language" },
            { status: 500 }
        );
    }
}
