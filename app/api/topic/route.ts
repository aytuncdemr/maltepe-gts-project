import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET() {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM SUBJECT_TOPIC ORDER BY subject_topic_id DESC"
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching topics:", error);
        return NextResponse.json(
            { error: "Failed to fetch topics" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { topic_name } = body;

        if (!topic_name) {
            return NextResponse.json(
                { error: "Topic name is required" },
                { status: 400 }
            );
        }

        const [result] = await pool.query<ResultSetHeader>(
            "INSERT INTO SUBJECT_TOPIC (topic_name) VALUES (?)",
            [topic_name]
        );

        return NextResponse.json({
            subject_topic_id: result.insertId,
            topic_name,
        });
    } catch (error) {
        console.error("Error creating topic:", error);
        return NextResponse.json(
            { error: "Failed to create topic" },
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
                { error: "Topic ID is required" },
                { status: 400 }
            );
        }

        // Check if topic is associated with any thesis
        const [topicCheck] = await pool.query<RowDataPacket[]>(
            "SELECT COUNT(*) as count FROM THESIS_SUBJECT_TOPIC WHERE subject_topic_id = ?",
            [id]
        );
        if (topicCheck[0].count > 0) {
            console.log("!!!!!!!!!!!!");
            return NextResponse.json(
                {
                    error: "Cannot delete: This topic is associated with one or more theses",
                },
                { status: 400 }
            );
        }

        await pool.query(
            "DELETE FROM SUBJECT_TOPIC WHERE subject_topic_id = ?",
            [id]
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting topic:", error);
        return NextResponse.json(
            { error: "Failed to delete topic" },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const body = await request.json();
        const { topic_name } = body;

        if (!id) {
            return NextResponse.json(
                { error: "Topic ID is required" },
                { status: 400 }
            );
        }

        if (!topic_name) {
            return NextResponse.json(
                { error: "Topic name is required" },
                { status: 400 }
            );
        }

        await pool.query(
            "UPDATE SUBJECT_TOPIC SET topic_name = ? WHERE subject_topic_id = ?",
            [topic_name, id]
        );

        return NextResponse.json({
            subject_topic_id: Number(id),
            topic_name,
        });
    } catch (error) {
        console.error("Error updating topic:", error);
        return NextResponse.json(
            { error: "Failed to update topic" },
            { status: 500 }
        );
    }
}
