import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { RowDataPacket, ResultSetHeader, PoolConnection } from "mysql2/promise";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        const thesisNo = searchParams.get("thesis_no");

        // If ID is provided, get detailed thesis information
        if (id) {
            const [thesisRows] = await pool.query<RowDataPacket[]>(
                `SELECT t.*, 
                        p.name as author_name, p.surname as author_surname,
                        i.institute_name, u.university_name,
                        l.language_name
                 FROM THESIS t
                 JOIN PERSON p ON t.author_id = p.person_id
                 JOIN INSTITUTE i ON t.institute_id = i.institute_id
                 JOIN UNIVERSITY u ON i.university_id = u.university_id
                 JOIN LANGUAGE l ON t.language_id = l.language_id
                 WHERE t.thesis_id = ?`,
                [id]
            );

            if (thesisRows.length === 0) {
                return NextResponse.json(
                    { error: "Thesis not found" },
                    { status: 404 }
                );
            }

            const thesis = thesisRows[0];

            // Get supervisors
            const [supervisors] = await pool.query<RowDataPacket[]>(
                `SELECT p.person_id, p.name, p.surname, s.role
                 FROM SUPERVISION s
                 JOIN PERSON p ON s.person_id = p.person_id
                 WHERE s.thesis_id = ?`,
                [id]
            );

            // Get keywords
            const [keywords] = await pool.query<RowDataPacket[]>(
                `SELECT k.keyword_id, k.keyword_text
                 FROM THESIS_KEYWORD tk
                 JOIN KEYWORD k ON tk.keyword_id = k.keyword_id
                 WHERE tk.thesis_id = ?`,
                [id]
            );

            // Get topics
            const [topics] = await pool.query<RowDataPacket[]>(
                `SELECT st.subject_topic_id, st.topic_name
                 FROM THESIS_SUBJECT_TOPIC tst
                 JOIN SUBJECT_TOPIC st ON tst.subject_topic_id = st.subject_topic_id
                 WHERE tst.thesis_id = ?`,
                [id]
            );

            return NextResponse.json({
                ...thesis,
                supervisors,
                keywords,
                topics,
            });
        }

        // If thesis_no is provided, search by thesis number
        if (thesisNo) {
            const [thesisRows] = await pool.query<RowDataPacket[]>(
                `SELECT t.*, 
                        p.name as author_name, p.surname as author_surname,
                        i.institute_name, u.university_name,
                        l.language_name
                 FROM THESIS t
                 JOIN PERSON p ON t.author_id = p.person_id
                 JOIN INSTITUTE i ON t.institute_id = i.institute_id
                 JOIN UNIVERSITY u ON i.university_id = u.university_id
                 JOIN LANGUAGE l ON t.language_id = l.language_id
                 WHERE t.thesis_no = ?`,
                [thesisNo]
            );

            if (thesisRows.length === 0) {
                return NextResponse.json(
                    { error: "Thesis not found with this thesis number" },
                    { status: 404 }
                );
            }

            const thesis = thesisRows[0];

            // Get supervisors
            const [supervisors] = await pool.query<RowDataPacket[]>(
                `SELECT p.person_id, p.name, p.surname, s.role
                 FROM SUPERVISION s
                 JOIN PERSON p ON s.person_id = p.person_id
                 WHERE s.thesis_id = ?`,
                [thesis.thesis_id]
            );

            // Get keywords
            const [keywords] = await pool.query<RowDataPacket[]>(
                `SELECT k.keyword_id, k.keyword_text
                 FROM THESIS_KEYWORD tk
                 JOIN KEYWORD k ON tk.keyword_id = k.keyword_id
                 WHERE tk.thesis_id = ?`,
                [thesis.thesis_id]
            );

            // Get topics
            const [topics] = await pool.query<RowDataPacket[]>(
                `SELECT st.subject_topic_id, st.topic_name
                 FROM THESIS_SUBJECT_TOPIC tst
                 JOIN SUBJECT_TOPIC st ON tst.subject_topic_id = st.subject_topic_id
                 WHERE tst.thesis_id = ?`,
                [thesis.thesis_id]
            );

            return NextResponse.json({
                ...thesis,
                supervisors,
                keywords,
                topics,
            });
        }

        // Otherwise, get all theses
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT t.*, 
                    p.name as author_name, p.surname as author_surname,
                    i.institute_name, u.university_name,
                    l.language_name
             FROM THESIS t
             JOIN PERSON p ON t.author_id = p.person_id
             JOIN INSTITUTE i ON t.institute_id = i.institute_id
             JOIN UNIVERSITY u ON i.university_id = u.university_id
             JOIN LANGUAGE l ON t.language_id = l.language_id
             ORDER BY t.thesis_id DESC`
        );
        return NextResponse.json(rows);
    } catch (error) {
        console.error("Error fetching theses:", error);
        return NextResponse.json(
            { error: "Failed to fetch theses" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    let connection: PoolConnection | null = null;

    try {
        const body = await request.json();
        const {
            thesis_no,
            title,
            abstract,
            year,
            author_id,
            institute_id,
            language_id,
            type,
            num_pages,
            submission_date,
            keywords, // Array of keyword texts (strings)
            topic_ids,
            supervisor_ids,
            cosupervisor_ids,
        } = body;

        if (
            !thesis_no ||
            !title ||
            !year ||
            !author_id ||
            !institute_id ||
            !language_id ||
            !type
        ) {
            return NextResponse.json(
                { error: "Required fields are missing" },
                { status: 400 }
            );
        }

        // Validate at least one supervisor
        if (
            !supervisor_ids ||
            !Array.isArray(supervisor_ids) ||
            supervisor_ids.length === 0
        ) {
            return NextResponse.json(
                { error: "At least one supervisor is required" },
                { status: 400 }
            );
        }

        // Get a connection from the pool for transaction
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Insert thesis
        const [result] = await connection.query<ResultSetHeader>(
            `INSERT INTO THESIS 
             (thesis_no, title, abstract, year, author_id, institute_id, language_id, type, num_pages, submission_date) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                thesis_no,
                title,
                abstract || null,
                year,
                author_id,
                institute_id,
                language_id,
                type,
                num_pages || null,
                submission_date || null,
            ]
        );

        const thesisId = result.insertId;

        // Insert supervisor relationships
        const supervisorValues = supervisor_ids.map((personId: number) => [
            thesisId,
            personId,
            "SUPERVISOR",
        ]);
        await connection.query(
            `INSERT INTO SUPERVISION (thesis_id, person_id, role) VALUES ?`,
            [supervisorValues]
        );

        // Insert co-supervisor relationships
        if (
            cosupervisor_ids &&
            Array.isArray(cosupervisor_ids) &&
            cosupervisor_ids.length > 0
        ) {
            const cosupervisorValues = cosupervisor_ids.map(
                (personId: number) => [thesisId, personId, "CO_SUPERVISOR"]
            );
            await connection.query(
                `INSERT INTO SUPERVISION (thesis_id, person_id, role) VALUES ?`,
                [cosupervisorValues]
            );
        }

        // Process keywords: create if not exists, then link to thesis
        if (keywords && Array.isArray(keywords) && keywords.length > 0) {
            const keywordIds: number[] = [];

            for (const keywordText of keywords) {
                // Check if keyword already exists
                const [existingKeyword] = await connection.query<
                    RowDataPacket[]
                >(`SELECT keyword_id FROM KEYWORD WHERE keyword_text = ?`, [
                    keywordText,
                ]);

                let keywordId: number;
                if (existingKeyword.length > 0) {
                    // Keyword exists, use existing ID
                    keywordId = existingKeyword[0].keyword_id;
                } else {
                    // Create new keyword
                    const [keywordResult] =
                        await connection.query<ResultSetHeader>(
                            `INSERT INTO KEYWORD (keyword_text) VALUES (?)`,
                            [keywordText]
                        );
                    keywordId = keywordResult.insertId;
                }
                keywordIds.push(keywordId);
            }

            // Insert keyword relationships
            const keywordValues = keywordIds.map((keywordId: number) => [
                thesisId,
                keywordId,
            ]);
            await connection.query(
                `INSERT INTO THESIS_KEYWORD (thesis_id, keyword_id) VALUES ?`,
                [keywordValues]
            );
        }

        // Insert topic relationships
        if (topic_ids && Array.isArray(topic_ids) && topic_ids.length > 0) {
            const topicValues = topic_ids.map((topicId: number) => [
                thesisId,
                topicId,
            ]);
            await connection.query(
                `INSERT INTO THESIS_SUBJECT_TOPIC (thesis_id, subject_topic_id) VALUES ?`,
                [topicValues]
            );
        }

        await connection.commit();

        return NextResponse.json({
            thesis_id: thesisId,
            ...body,
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error("Error creating thesis:", error);
        return NextResponse.json(
            { error: "Failed to create thesis" },
            { status: 500 }
        );
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

export async function PUT(request: NextRequest) {
    let connection: PoolConnection | null = null;

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Thesis ID is required" },
                { status: 400 }
            );
        }

        const body = await request.json();
        const {
            thesis_no,
            title,
            abstract,
            year,
            author_id,
            institute_id,
            language_id,
            type,
            num_pages,
            submission_date,
            keywords, // Array of keyword texts (strings)
            topic_ids,
            supervisor_ids,
            cosupervisor_ids,
        } = body;

        if (
            !thesis_no ||
            !title ||
            !year ||
            !author_id ||
            !institute_id ||
            !language_id ||
            !type
        ) {
            return NextResponse.json(
                { error: "Required fields are missing" },
                { status: 400 }
            );
        }

        // Validate at least one supervisor
        if (
            !supervisor_ids ||
            !Array.isArray(supervisor_ids) ||
            supervisor_ids.length === 0
        ) {
            return NextResponse.json(
                { error: "At least one supervisor is required" },
                { status: 400 }
            );
        }

        // Get a connection from the pool for transaction
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Update thesis
        await connection.query(
            `UPDATE THESIS SET 
             thesis_no = ?, title = ?, abstract = ?, year = ?, author_id = ?, 
             institute_id = ?, language_id = ?, type = ?, num_pages = ?, submission_date = ?
             WHERE thesis_id = ?`,
            [
                thesis_no,
                title,
                abstract || null,
                year,
                author_id,
                institute_id,
                language_id,
                type,
                num_pages || null,
                submission_date || null,
                id,
            ]
        );

        // Delete existing supervision records and re-insert
        await connection.query(`DELETE FROM SUPERVISION WHERE thesis_id = ?`, [
            id,
        ]);

        // Insert supervisor relationships
        const supervisorValues = supervisor_ids.map((personId: number) => [
            id,
            personId,
            "SUPERVISOR",
        ]);
        await connection.query(
            `INSERT INTO SUPERVISION (thesis_id, person_id, role) VALUES ?`,
            [supervisorValues]
        );

        // Insert co-supervisor relationships
        if (
            cosupervisor_ids &&
            Array.isArray(cosupervisor_ids) &&
            cosupervisor_ids.length > 0
        ) {
            const cosupervisorValues = cosupervisor_ids.map(
                (personId: number) => [id, personId, "CO_SUPERVISOR"]
            );
            await connection.query(
                `INSERT INTO SUPERVISION (thesis_id, person_id, role) VALUES ?`,
                [cosupervisorValues]
            );
        }

        // Delete existing keyword relationships and re-insert
        await connection.query(
            `DELETE FROM THESIS_KEYWORD WHERE thesis_id = ?`,
            [id]
        );

        // Process keywords: create if not exists, then link to thesis
        if (keywords && Array.isArray(keywords) && keywords.length > 0) {
            const keywordIds: number[] = [];

            for (const keywordText of keywords) {
                // Check if keyword already exists
                const [existingKeyword] = await connection.query<
                    RowDataPacket[]
                >(`SELECT keyword_id FROM KEYWORD WHERE keyword_text = ?`, [
                    keywordText,
                ]);

                let keywordId: number;
                if (existingKeyword.length > 0) {
                    // Keyword exists, use existing ID
                    keywordId = existingKeyword[0].keyword_id;
                } else {
                    // Create new keyword
                    const [keywordResult] =
                        await connection.query<ResultSetHeader>(
                            `INSERT INTO KEYWORD (keyword_text) VALUES (?)`,
                            [keywordText]
                        );
                    keywordId = keywordResult.insertId;
                }
                keywordIds.push(keywordId);
            }

            // Insert keyword relationships
            const keywordValues = keywordIds.map((keywordId: number) => [
                id,
                keywordId,
            ]);
            await connection.query(
                `INSERT INTO THESIS_KEYWORD (thesis_id, keyword_id) VALUES ?`,
                [keywordValues]
            );
        }

        // Delete existing topic relationships and re-insert
        await connection.query(
            `DELETE FROM THESIS_SUBJECT_TOPIC WHERE thesis_id = ?`,
            [id]
        );

        // Insert topic relationships
        if (topic_ids && Array.isArray(topic_ids) && topic_ids.length > 0) {
            const topicValues = topic_ids.map((topicId: number) => [
                id,
                topicId,
            ]);
            await connection.query(
                `INSERT INTO THESIS_SUBJECT_TOPIC (thesis_id, subject_topic_id) VALUES ?`,
                [topicValues]
            );
        }

        await connection.commit();

        return NextResponse.json({
            thesis_id: id,
            ...body,
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error("Error updating thesis:", error);
        return NextResponse.json(
            { error: "Failed to update thesis" },
            { status: 500 }
        );
    } finally {
        if (connection) {
            connection.release();
        }
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Thesis ID is required" },
                { status: 400 }
            );
        }

        await pool.query("DELETE FROM THESIS WHERE thesis_id = ?", [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting thesis:", error);
        return NextResponse.json(
            { error: "Failed to delete thesis" },
            { status: 500 }
        );
    }
}
