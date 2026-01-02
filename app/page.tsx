"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
    Trash2,
    Plus,
    X,
    Loader2,
    Eye,
    Pencil,
    Search,
    CheckCircle,
    AlertCircle,
} from "lucide-react";

interface University {
    university_id: number;
    university_name: string;
}

interface Institute {
    institute_id: number;
    institute_name: string;
    university_id: number;
    university_name?: string;
}

interface Person {
    person_id: number;
    name: string;
    surname: string;
    email: string | null;
}

interface Language {
    language_id: number;
    language_name: string;
}

interface Topic {
    subject_topic_id: number;
    topic_name: string;
}

interface Thesis {
    thesis_id: number;
    thesis_no: number;
    title: string;
    abstract: string | null;
    year: number;
    author_id: number;
    institute_id: number;
    language_id: number;
    type:
        | "Master"
        | "Doctorate"
        | "Specialization in Medicine"
        | "Proficiency in Art";
    num_pages: number | null;
    submission_date: string | null;
    author_name?: string;
    author_surname?: string;
    institute_name?: string;
    university_name?: string;
    language_name?: string;
}

interface ThesisDetail extends Thesis {
    supervisors: {
        person_id: number;
        name: string;
        surname: string;
        role: string;
    }[];
    keywords: { keyword_id: number; keyword_text: string }[];
    topics: { subject_topic_id: number; topic_name: string }[];
}

type DataType = University | Institute | Person | Language | Topic | Thesis;

export default function Home() {
    const options = [
        "university",
        "institute",
        "thesis",
        "topic",
        "person",
        "language",
    ];

    const [activeTab, setActiveTab] = useState<string | null>(null);
    const [data, setData] = useState<DataType[]>([]);
    const [loading, setLoading] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [formData, setFormData] = useState<Record<string, string | number>>(
        {}
    );
    const [submitting, setSubmitting] = useState(false);

    const [universities, setUniversities] = useState<University[]>([]);
    const [institutes, setInstitutes] = useState<Institute[]>([]);
    const [persons, setPersons] = useState<Person[]>([]);
    const [languages, setLanguages] = useState<Language[]>([]);
    const [topics, setTopics] = useState<Topic[]>([]);
    const [keywordInput, setKeywordInput] = useState<string>("");
    const [selectedTopics, setSelectedTopics] = useState<number[]>([]);
    const [selectedSupervisors, setSelectedSupervisors] = useState<number[]>(
        []
    );
    const [selectedCoSupervisors, setSelectedCoSupervisors] = useState<
        number[]
    >([]);
    const [showThesisDetail, setShowThesisDetail] = useState(false);
    const [thesisDetail, setThesisDetail] = useState<ThesisDetail | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [editingItem, setEditingItem] = useState<DataType | null>(null);
    const [showEditForm, setShowEditForm] = useState(false);
    const [thesisSearchNo, setThesisSearchNo] = useState("");
    const [searchingThesis, setSearchingThesis] = useState(false);
    const [toast, setToast] = useState<{
        show: boolean;
        type: "success" | "error";
        title: string;
        message: string;
    } | null>(null);

    // Show toast notification
    const showToast = (
        type: "success" | "error",
        title: string,
        message: string
    ) => {
        setToast({ show: true, type, title, message });
        // Auto-hide after 5 seconds
        setTimeout(() => {
            setToast(null);
        }, 5000);
    };

    const fetchData = useCallback(async (tab: string) => {
        setLoading(true);
        try {
            const response = await fetch(`/api/${tab}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch ${tab}`);
            }
            const result = await response.json();
            setData(result);
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "An error occurred";
            showToast("error", "Fetch Failed", errorMessage);
            setData([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchDropdownData = useCallback(async () => {
        try {
            const [uniRes, instRes, personRes, langRes, topicRes] =
                await Promise.all([
                    fetch("/api/university"),
                    fetch("/api/institute"),
                    fetch("/api/person"),
                    fetch("/api/language"),
                    fetch("/api/topic"),
                ]);

            if (uniRes.ok) setUniversities(await uniRes.json());
            if (instRes.ok) setInstitutes(await instRes.json());
            if (personRes.ok) setPersons(await personRes.json());
            if (langRes.ok) setLanguages(await langRes.json());
            if (topicRes.ok) setTopics(await topicRes.json());
        } catch (err) {
            console.error("Error fetching dropdown data:", err);
        }
    }, []);

    useEffect(() => {
        if (activeTab) {
            fetchData(activeTab);
            fetchDropdownData();
        }
    }, [activeTab, fetchData, fetchDropdownData]);

    const handleDelete = async (id: number) => {
        if (!activeTab) return;
        if (!confirm("Are you sure you want to delete this item?")) return;

        try {
            const response = await fetch(`/api/${activeTab}?id=${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to delete");
            }

            showToast(
                "success",
                "Deleted Successfully",
                `The ${activeTab} record has been deleted.`
            );
            fetchData(activeTab);
            fetchDropdownData();
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "Failed to delete";
            showToast("error", "Delete Failed", errorMessage);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeTab) return;

        setSubmitting(true);
        try {
            // For thesis, include keywords (as text) and topics
            const keywordTexts = keywordInput
                .split(",")
                .map((k) => k.trim())
                .filter((k) => k.length > 0);
            const submitData =
                activeTab === "thesis"
                    ? {
                          ...formData,
                          keywords: keywordTexts,
                          topic_ids: selectedTopics,
                          supervisor_ids: selectedSupervisors,
                          cosupervisor_ids: selectedCoSupervisors,
                      }
                    : formData;

            const response = await fetch(`/api/${activeTab}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(submitData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to create");
            }

            setFormData({});
            setKeywordInput("");
            setSelectedTopics([]);
            setSelectedSupervisors([]);
            setSelectedCoSupervisors([]);
            setShowAddForm(false);
            showToast(
                "success",
                "Created Successfully",
                `New ${activeTab} has been added to the database.`
            );
            fetchData(activeTab);
            fetchDropdownData();
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "Failed to create";
            showToast("error", "Creation Failed", errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = async (item: DataType) => {
        if (activeTab === "thesis") {
            // For thesis, we need to fetch full details including supervisors, keywords, topics
            const thesis = item as Thesis;
            try {
                const response = await fetch(
                    `/api/thesis?id=${thesis.thesis_id}`
                );
                if (!response.ok) {
                    throw new Error("Failed to fetch thesis details");
                }
                const thesisDetail = await response.json();

                // Populate form with thesis data
                const editFormData: Record<string, string | number> = {
                    thesis_no: thesisDetail.thesis_no,
                    title: thesisDetail.title,
                    abstract: thesisDetail.abstract || "",
                    year: thesisDetail.year,
                    author_id: thesisDetail.author_id,
                    institute_id: thesisDetail.institute_id,
                    language_id: thesisDetail.language_id,
                    type: thesisDetail.type,
                    num_pages: thesisDetail.num_pages || "",
                    submission_date: thesisDetail.submission_date
                        ? thesisDetail.submission_date.split("T")[0]
                        : "",
                };
                setFormData(editFormData);

                // Set keywords
                if (thesisDetail.keywords && thesisDetail.keywords.length > 0) {
                    const keywordTexts = thesisDetail.keywords.map(
                        (k: { keyword_text: string }) => k.keyword_text
                    );
                    setKeywordInput(keywordTexts.join(", "));
                } else {
                    setKeywordInput("");
                }

                // Set topics
                if (thesisDetail.topics && thesisDetail.topics.length > 0) {
                    setSelectedTopics(
                        thesisDetail.topics.map(
                            (t: { subject_topic_id: number }) =>
                                t.subject_topic_id
                        )
                    );
                } else {
                    setSelectedTopics([]);
                }

                // Set supervisors and co-supervisors
                const supervisors =
                    thesisDetail.supervisors?.filter(
                        (s: { role: string }) => s.role === "SUPERVISOR"
                    ) || [];
                const coSupervisors =
                    thesisDetail.supervisors?.filter(
                        (s: { role: string }) => s.role === "CO_SUPERVISOR"
                    ) || [];

                setSelectedSupervisors(
                    supervisors.map((s: { person_id: number }) => s.person_id)
                );
                setSelectedCoSupervisors(
                    coSupervisors.map((s: { person_id: number }) => s.person_id)
                );

                setEditingItem(item);
                setShowEditForm(true);
            } catch (err) {
                const errorMessage =
                    err instanceof Error
                        ? err.message
                        : "Failed to load thesis details";
                showToast("error", "Edit Failed", errorMessage);
            }
        } else {
            // For other entities, use simple edit
            setEditingItem(item);
            // Populate form with current values
            const editFormData: Record<string, string | number> = {};
            Object.entries(item).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    editFormData[key] = value;
                }
            });
            setFormData(editFormData);
            setShowEditForm(true);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeTab || !editingItem) return;

        setSubmitting(true);
        try {
            const idField = getIdField(activeTab);
            const id = (editingItem as unknown as Record<string, number>)[
                idField
            ];

            let bodyData: Record<string, unknown> = formData;

            // For thesis, include keywords, topics, supervisors
            if (activeTab === "thesis") {
                // Process keywords from input
                const keywordsArray = keywordInput
                    .split(",")
                    .map((k) => k.trim())
                    .filter((k) => k.length > 0);

                bodyData = {
                    ...formData,
                    keywords: keywordsArray,
                    topic_ids: selectedTopics,
                    supervisor_ids: selectedSupervisors,
                    cosupervisor_ids: selectedCoSupervisors,
                };
            }

            const response = await fetch(`/api/${activeTab}?id=${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(bodyData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to update");
            }

            setFormData({});
            setEditingItem(null);
            setShowEditForm(false);
            setKeywordInput("");
            setSelectedTopics([]);
            setSelectedSupervisors([]);
            setSelectedCoSupervisors([]);
            showToast(
                "success",
                "Updated Successfully",
                `The ${activeTab} record has been updated.`
            );
            fetchData(activeTab);
            fetchDropdownData();
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "Failed to update";
            showToast("error", "Update Failed", errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const searchThesisByNo = async () => {
        if (!thesisSearchNo.trim()) {
            showToast(
                "error",
                "Search Error",
                "Please enter a thesis number to search."
            );
            return;
        }

        setSearchingThesis(true);
        try {
            const response = await fetch(
                `/api/thesis?thesis_no=${thesisSearchNo}`
            );
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Thesis not found");
            }
            const result = await response.json();
            setThesisDetail(result);
            setShowThesisDetail(true);
            showToast(
                "success",
                "Thesis Found",
                `Found thesis: "${result.title}"`
            );
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "Thesis not found";
            showToast("error", "Search Failed", errorMessage);
        } finally {
            setSearchingThesis(false);
        }
    };

    const handleInputChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
    ) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "number" ? (value ? Number(value) : "") : value,
        }));
    };

    const fetchThesisDetail = async (thesisId: number) => {
        setLoadingDetail(true);
        try {
            const response = await fetch(`/api/thesis?id=${thesisId}`);
            if (!response.ok) {
                throw new Error("Failed to fetch thesis details");
            }
            const result = await response.json();
            setThesisDetail(result);
            setShowThesisDetail(true);
        } catch (err) {
            const errorMessage =
                err instanceof Error
                    ? err.message
                    : "Failed to fetch thesis details";
            showToast("error", "Load Failed", errorMessage);
        } finally {
            setLoadingDetail(false);
        }
    };

    const getIdField = (tab: string): string => {
        const idFields: Record<string, string> = {
            university: "university_id",
            institute: "institute_id",
            thesis: "thesis_id",
            person: "person_id",
            topic: "subject_topic_id",
            language: "language_id",
        };
        return idFields[tab] || "id";
    };

    const renderTableHeaders = () => {
        switch (activeTab) {
            case "university":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            University Name
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            case "institute":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Institute Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            University
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            case "person":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Surname
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Email
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            case "language":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Language Name
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            case "topic":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Topic Name
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            case "thesis":
                return (
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Thesis No
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Title
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Author
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Year
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Type
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                        </th>
                    </tr>
                );
            default:
                return null;
        }
    };

    const renderTableRows = () => {
        if (!activeTab) return null;

        return data.map((item) => {
            const idField = getIdField(activeTab);
            const id = (item as unknown as Record<string, number>)[idField];

            switch (activeTab) {
                case "university": {
                    const uni = item as University;
                    return (
                        <tr key={Math.random()} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {uni.university_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {uni.university_name}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(uni)}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(id)}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                case "institute": {
                    const inst = item as Institute;
                    return (
                        <tr key={Math.random()} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {inst.institute_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {inst.institute_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {inst.university_name}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(inst)}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(id)}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                case "person": {
                    const person = item as Person;
                    return (
                        <tr key={Math.random()} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {person.person_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {person.name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {person.surname}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {person.email || "-"}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(person)}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(id)}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                case "language": {
                    const lang = item as Language;
                    return (
                        <tr key={Math.random()} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {lang.language_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {lang.language_name}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(lang)}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(id)}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                case "topic": {
                    const topic = item as Topic;
                    return (
                        <tr key={Math.random()} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {topic.subject_topic_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {topic.topic_name}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(topic)}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(id)}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                case "thesis": {
                    const thesis = item as Thesis;
                    return (
                        <tr
                            key={Math.random()}
                            className="hover:bg-gray-50 cursor-pointer"
                            onClick={() => fetchThesisDetail(thesis.thesis_id)}
                        >
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {thesis.thesis_id}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {thesis.thesis_no}
                            </td>
                            <td
                                className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate"
                                title={thesis.title}
                            >
                                {thesis.title}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {thesis.author_name} {thesis.author_surname}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {thesis.year}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-900">
                                {thesis.type}
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            fetchThesisDetail(thesis.thesis_id);
                                        }}
                                        className="text-blue-600 hover:text-blue-800 transition-colors"
                                        title="View Details"
                                    >
                                        <Eye size={18} />
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleEdit(thesis);
                                        }}
                                        className="text-green-600 hover:text-green-800 transition-colors"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete(id);
                                        }}
                                        className="text-red-600 hover:text-red-800 transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                }
                default:
                    return null;
            }
        });
    };

    const renderAddForm = () => {
        if (!showAddForm || !activeTab) return null;

        const inputClassName =
            "mt-1 block w-full px-3 py-2 border border-gray-300 dark:text-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm";
        const labelClassName = "block text-sm font-medium text-gray-700";

        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div
                    className={`bg-white rounded-lg shadow-xl p-6 max-h-[90vh] overflow-y-auto ${
                        activeTab === "thesis"
                            ? "w-full max-w-4xl"
                            : "w-full max-w-md"
                    }`}
                >
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">
                            Add New{" "}
                            {activeTab.charAt(0).toUpperCase() +
                                activeTab.slice(1)}
                        </h3>
                        <button
                            onClick={() => {
                                setShowAddForm(false);
                                setFormData({});
                                setKeywordInput("");
                                setSelectedTopics([]);
                                setSelectedSupervisors([]);
                                setSelectedCoSupervisors([]);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {activeTab === "university" && (
                            <div>
                                <label className={labelClassName}>
                                    University Name *
                                </label>
                                <input
                                    type="text"
                                    name="university_name"
                                    value={
                                        (formData.university_name as string) ||
                                        ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter university name"
                                />
                            </div>
                        )}

                        {activeTab === "institute" && (
                            <>
                                <div>
                                    <label className={labelClassName}>
                                        Institute Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="institute_name"
                                        value={
                                            (formData.institute_name as string) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter institute name"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        University *
                                    </label>
                                    <select
                                        name="university_id"
                                        value={
                                            (formData.university_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select a university
                                        </option>
                                        {universities.map((uni) => (
                                            <option
                                                key={uni.university_id}
                                                value={uni.university_id}
                                            >
                                                {uni.university_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </>
                        )}

                        {activeTab === "person" && (
                            <>
                                <div>
                                    <label className={labelClassName}>
                                        Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={(formData.name as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter name"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Surname *
                                    </label>
                                    <input
                                        type="text"
                                        name="surname"
                                        value={
                                            (formData.surname as string) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter surname"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={(formData.email as string) || ""}
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                        placeholder="Enter email"
                                    />
                                </div>
                            </>
                        )}

                        {activeTab === "language" && (
                            <div>
                                <label className={labelClassName}>
                                    Language Name *
                                </label>
                                <input
                                    type="text"
                                    name="language_name"
                                    value={
                                        (formData.language_name as string) || ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter language name"
                                />
                            </div>
                        )}

                        {activeTab === "topic" && (
                            <div>
                                <label className={labelClassName}>
                                    Topic Name *
                                </label>
                                <input
                                    type="text"
                                    name="topic_name"
                                    value={
                                        (formData.topic_name as string) || ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter topic name"
                                />
                            </div>
                        )}

                        {activeTab === "thesis" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClassName}>
                                        Thesis No * (0-9999999)
                                    </label>
                                    <input
                                        type="number"
                                        name="thesis_no"
                                        value={
                                            (formData.thesis_no as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        min={0}
                                        className={inputClassName}
                                        placeholder="Enter thesis number"
                                        maxLength={7}
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Year *
                                    </label>
                                    <input
                                        type="number"
                                        name="year"
                                        value={(formData.year as number) || ""}
                                        onChange={handleInputChange}
                                        required
                                        min={1900}
                                        max={2100}
                                        className={inputClassName}
                                        placeholder="Enter year"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Title *
                                    </label>
                                    <input
                                        type="text"
                                        name="title"
                                        value={(formData.title as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter thesis title"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Abstract
                                    </label>
                                    <textarea
                                        name="abstract"
                                        value={
                                            (formData.abstract as string) || ""
                                        }
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                        rows={3}
                                        placeholder="Enter abstract (optional, max 5000 chars)"
                                        maxLength={5000}
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Author *
                                    </label>
                                    <select
                                        name="author_id"
                                        value={
                                            (formData.author_id as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select an author
                                        </option>
                                        {persons.map((person) => (
                                            <option
                                                key={person.person_id}
                                                value={person.person_id}
                                            >
                                                {person.name} {person.surname}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Institute *
                                    </label>
                                    <select
                                        name="institute_id"
                                        value={
                                            (formData.institute_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select an institute
                                        </option>
                                        {institutes.map((inst) => (
                                            <option
                                                key={inst.institute_id}
                                                value={inst.institute_id}
                                            >
                                                {inst.institute_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Language *
                                    </label>
                                    <select
                                        name="language_id"
                                        value={
                                            (formData.language_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select a language
                                        </option>
                                        {languages.map((lang) => (
                                            <option
                                                key={lang.language_id}
                                                value={lang.language_id}
                                            >
                                                {lang.language_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Type *
                                    </label>
                                    <select
                                        name="type"
                                        value={(formData.type as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">Select type</option>
                                        <option value="Master">Master</option>
                                        <option value="Doctorate">
                                            Doctorate
                                        </option>
                                        <option value="Specialization in Medicine">
                                            Specialization in Medicine
                                        </option>
                                        <option value="Proficiency in Art">
                                            Proficiency in Art
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Number of Pages
                                    </label>
                                    <input
                                        type="number"
                                        name="num_pages"
                                        value={
                                            (formData.num_pages as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        min={1}
                                        className={inputClassName}
                                        placeholder="Enter number of pages (optional)"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Submission Date
                                    </label>
                                    <input
                                        type="date"
                                        name="submission_date"
                                        value={
                                            (formData.submission_date as string) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Keywords
                                        <span className="text-xs text-gray-500 font-normal ml-2">
                                            (comma-separated)
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={keywordInput}
                                        onChange={(e) =>
                                            setKeywordInput(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="e.g. machine learning, neural networks, AI"
                                    />
                                    {keywordInput.trim() && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {
                                                keywordInput
                                                    .split(",")
                                                    .map((k) => k.trim())
                                                    .filter((k) => k.length > 0)
                                                    .length
                                            }{" "}
                                            keyword(s) entered
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Topics
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {topics.length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No topics available. Add topics
                                                first.
                                            </p>
                                        ) : (
                                            topics.map((topic) => (
                                                <label
                                                    key={topic.subject_topic_id}
                                                    className="flex items-center gap-2 py-1"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedTopics.includes(
                                                            topic.subject_topic_id
                                                        )}
                                                        onChange={(e) => {
                                                            if (
                                                                e.target.checked
                                                            ) {
                                                                setSelectedTopics(
                                                                    [
                                                                        ...selectedTopics,
                                                                        topic.subject_topic_id,
                                                                    ]
                                                                );
                                                            } else {
                                                                setSelectedTopics(
                                                                    selectedTopics.filter(
                                                                        (id) =>
                                                                            id !==
                                                                            topic.subject_topic_id
                                                                    )
                                                                );
                                                            }
                                                        }}
                                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-gray-700">
                                                        {topic.topic_name}
                                                    </span>
                                                </label>
                                            ))
                                        )}
                                    </div>
                                    {selectedTopics.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedTopics.length} topic(s)
                                            selected
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Supervisor(s) *{" "}
                                        <span className="text-xs text-gray-500">
                                            (at least one required)
                                        </span>
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {persons.filter(
                                            (p) =>
                                                p.person_id !==
                                                Number(formData.author_id)
                                        ).length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No persons available. Add
                                                persons first.
                                            </p>
                                        ) : (
                                            persons
                                                .filter(
                                                    (p) =>
                                                        p.person_id !==
                                                            Number(
                                                                formData.author_id
                                                            ) &&
                                                        !selectedCoSupervisors.includes(
                                                            p.person_id
                                                        )
                                                )
                                                .map((person) => (
                                                    <label
                                                        key={person.person_id}
                                                        className="flex items-center gap-2 py-1"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedSupervisors.includes(
                                                                person.person_id
                                                            )}
                                                            onChange={(e) => {
                                                                if (
                                                                    e.target
                                                                        .checked
                                                                ) {
                                                                    setSelectedSupervisors(
                                                                        [
                                                                            ...selectedSupervisors,
                                                                            person.person_id,
                                                                        ]
                                                                    );
                                                                } else {
                                                                    setSelectedSupervisors(
                                                                        selectedSupervisors.filter(
                                                                            (
                                                                                id
                                                                            ) =>
                                                                                id !==
                                                                                person.person_id
                                                                        )
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-gray-700">
                                                            {person.name}{" "}
                                                            {person.surname}
                                                        </span>
                                                    </label>
                                                ))
                                        )}
                                    </div>
                                    {selectedSupervisors.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedSupervisors.length}{" "}
                                            supervisor(s) selected
                                        </p>
                                    )}
                                    {selectedSupervisors.length === 0 && (
                                        <p className="text-xs text-red-500 mt-1">
                                            Please select at least one
                                            supervisor
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Co-Supervisor(s){" "}
                                        <span className="text-xs text-gray-500">
                                            (optional)
                                        </span>
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {persons.filter(
                                            (p) =>
                                                p.person_id !==
                                                    Number(
                                                        formData.author_id
                                                    ) &&
                                                !selectedSupervisors.includes(
                                                    p.person_id
                                                )
                                        ).length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No additional persons available.
                                            </p>
                                        ) : (
                                            persons
                                                .filter(
                                                    (p) =>
                                                        p.person_id !==
                                                            Number(
                                                                formData.author_id
                                                            ) &&
                                                        !selectedSupervisors.includes(
                                                            p.person_id
                                                        )
                                                )
                                                .map((person) => (
                                                    <label
                                                        key={person.person_id}
                                                        className="flex items-center gap-2 py-1"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedCoSupervisors.includes(
                                                                person.person_id
                                                            )}
                                                            onChange={(e) => {
                                                                if (
                                                                    e.target
                                                                        .checked
                                                                ) {
                                                                    setSelectedCoSupervisors(
                                                                        [
                                                                            ...selectedCoSupervisors,
                                                                            person.person_id,
                                                                        ]
                                                                    );
                                                                } else {
                                                                    setSelectedCoSupervisors(
                                                                        selectedCoSupervisors.filter(
                                                                            (
                                                                                id
                                                                            ) =>
                                                                                id !==
                                                                                person.person_id
                                                                        )
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-gray-700">
                                                            {person.name}{" "}
                                                            {person.surname}
                                                        </span>
                                                    </label>
                                                ))
                                        )}
                                    </div>
                                    {selectedCoSupervisors.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedCoSupervisors.length}{" "}
                                            co-supervisor(s) selected
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 pt-4">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {submitting && (
                                    <Loader2
                                        className="animate-spin"
                                        size={18}
                                    />
                                )}
                                {submitting ? "Adding..." : "Add"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAddForm(false);
                                    setFormData({});
                                    setKeywordInput("");
                                    setSelectedTopics([]);
                                    setSelectedSupervisors([]);
                                    setSelectedCoSupervisors([]);
                                }}
                                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    const renderEditForm = () => {
        if (!showEditForm || !activeTab || !editingItem) return null;

        const inputClassName =
            "mt-1 block w-full px-3 py-2 border border-gray-300 dark:text-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm";
        const labelClassName = "block text-sm font-medium text-gray-700";

        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div
                    className={`bg-white rounded-lg shadow-xl p-6 max-h-[90vh] overflow-y-auto ${
                        activeTab === "thesis"
                            ? "w-full max-w-4xl"
                            : "w-full max-w-md"
                    }`}
                >
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">
                            Edit{" "}
                            {activeTab.charAt(0).toUpperCase() +
                                activeTab.slice(1)}
                        </h3>
                        <button
                            onClick={() => {
                                setShowEditForm(false);
                                setEditingItem(null);
                                setFormData({});
                                setKeywordInput("");
                                setSelectedTopics([]);
                                setSelectedSupervisors([]);
                                setSelectedCoSupervisors([]);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleUpdate} className="space-y-4">
                        {activeTab === "university" && (
                            <div>
                                <label className={labelClassName}>
                                    University Name *
                                </label>
                                <input
                                    type="text"
                                    name="university_name"
                                    value={
                                        (formData.university_name as string) ||
                                        ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter university name"
                                />
                            </div>
                        )}

                        {activeTab === "institute" && (
                            <>
                                <div>
                                    <label className={labelClassName}>
                                        Institute Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="institute_name"
                                        value={
                                            (formData.institute_name as string) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter institute name"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        University *
                                    </label>
                                    <select
                                        name="university_id"
                                        value={
                                            (formData.university_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select a university
                                        </option>
                                        {universities.map((uni) => (
                                            <option
                                                key={uni.university_id}
                                                value={uni.university_id}
                                            >
                                                {uni.university_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </>
                        )}

                        {activeTab === "person" && (
                            <>
                                <div>
                                    <label className={labelClassName}>
                                        Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={(formData.name as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter name"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Surname *
                                    </label>
                                    <input
                                        type="text"
                                        name="surname"
                                        value={
                                            (formData.surname as string) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter surname"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={(formData.email as string) || ""}
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                        placeholder="Enter email"
                                    />
                                </div>
                            </>
                        )}

                        {activeTab === "language" && (
                            <div>
                                <label className={labelClassName}>
                                    Language Name *
                                </label>
                                <input
                                    type="text"
                                    name="language_name"
                                    value={
                                        (formData.language_name as string) || ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter language name"
                                />
                            </div>
                        )}

                        {activeTab === "topic" && (
                            <div>
                                <label className={labelClassName}>
                                    Topic Name *
                                </label>
                                <input
                                    type="text"
                                    name="topic_name"
                                    value={
                                        (formData.topic_name as string) || ""
                                    }
                                    onChange={handleInputChange}
                                    required
                                    className={inputClassName}
                                    placeholder="Enter topic name"
                                />
                            </div>
                        )}

                        {activeTab === "thesis" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClassName}>
                                        Thesis No *
                                    </label>
                                    <input
                                        type="number"
                                        name="thesis_no"
                                        value={
                                            (formData.thesis_no as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        min={0}
                                        className={inputClassName}
                                        placeholder="Enter thesis number"
                                        maxLength={7}
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Year *
                                    </label>
                                    <input
                                        type="number"
                                        name="year"
                                        value={(formData.year as number) || ""}
                                        onChange={handleInputChange}
                                        required
                                        min={1900}
                                        max={2100}
                                        className={inputClassName}
                                        placeholder="Enter year"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Title *
                                    </label>
                                    <input
                                        type="text"
                                        name="title"
                                        value={(formData.title as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                        placeholder="Enter thesis title"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Abstract
                                    </label>
                                    <textarea
                                        name="abstract"
                                        value={
                                            (formData.abstract as string) || ""
                                        }
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                        rows={3}
                                        placeholder="Enter abstract (optional, max 5000 chars)"
                                        maxLength={5000}
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Author *
                                    </label>
                                    <select
                                        name="author_id"
                                        value={
                                            (formData.author_id as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select an author
                                        </option>
                                        {persons.map((person) => (
                                            <option
                                                key={person.person_id}
                                                value={person.person_id}
                                            >
                                                {person.name} {person.surname}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Institute *
                                    </label>
                                    <select
                                        name="institute_id"
                                        value={
                                            (formData.institute_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select an institute
                                        </option>
                                        {institutes.map((inst) => (
                                            <option
                                                key={inst.institute_id}
                                                value={inst.institute_id}
                                            >
                                                {inst.institute_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Language *
                                    </label>
                                    <select
                                        name="language_id"
                                        value={
                                            (formData.language_id as number) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">
                                            Select a language
                                        </option>
                                        {languages.map((lang) => (
                                            <option
                                                key={lang.language_id}
                                                value={lang.language_id}
                                            >
                                                {lang.language_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Type *
                                    </label>
                                    <select
                                        name="type"
                                        value={(formData.type as string) || ""}
                                        onChange={handleInputChange}
                                        required
                                        className={inputClassName}
                                    >
                                        <option value="">Select type</option>
                                        <option value="Master">Master</option>
                                        <option value="Doctorate">
                                            Doctorate
                                        </option>
                                        <option value="Specialization in Medicine">
                                            Specialization in Medicine
                                        </option>
                                        <option value="Proficiency in Art">
                                            Proficiency in Art
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Number of Pages
                                    </label>
                                    <input
                                        type="number"
                                        name="num_pages"
                                        value={
                                            (formData.num_pages as number) || ""
                                        }
                                        onChange={handleInputChange}
                                        min={1}
                                        className={inputClassName}
                                        placeholder="Enter number of pages (optional)"
                                    />
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Submission Date
                                    </label>
                                    <input
                                        type="date"
                                        name="submission_date"
                                        value={
                                            (formData.submission_date as string) ||
                                            ""
                                        }
                                        onChange={handleInputChange}
                                        className={inputClassName}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelClassName}>
                                        Keywords
                                        <span className="text-xs text-gray-500 font-normal ml-2">
                                            (comma-separated)
                                        </span>
                                    </label>
                                    <input
                                        type="text"
                                        value={keywordInput}
                                        onChange={(e) =>
                                            setKeywordInput(e.target.value)
                                        }
                                        className={inputClassName}
                                        placeholder="e.g. machine learning, neural networks, AI"
                                    />
                                    {keywordInput.trim() && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {
                                                keywordInput
                                                    .split(",")
                                                    .map((k) => k.trim())
                                                    .filter((k) => k.length > 0)
                                                    .length
                                            }{" "}
                                            keyword(s) entered
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Topics
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {topics.length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No topics available. Add topics
                                                first.
                                            </p>
                                        ) : (
                                            topics.map((topic) => (
                                                <label
                                                    key={topic.subject_topic_id}
                                                    className="flex items-center gap-2 py-1"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedTopics.includes(
                                                            topic.subject_topic_id
                                                        )}
                                                        onChange={(e) => {
                                                            if (
                                                                e.target.checked
                                                            ) {
                                                                setSelectedTopics(
                                                                    [
                                                                        ...selectedTopics,
                                                                        topic.subject_topic_id,
                                                                    ]
                                                                );
                                                            } else {
                                                                setSelectedTopics(
                                                                    selectedTopics.filter(
                                                                        (id) =>
                                                                            id !==
                                                                            topic.subject_topic_id
                                                                    )
                                                                );
                                                            }
                                                        }}
                                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-gray-700">
                                                        {topic.topic_name}
                                                    </span>
                                                </label>
                                            ))
                                        )}
                                    </div>
                                    {selectedTopics.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedTopics.length} topic(s)
                                            selected
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Supervisor(s) *{" "}
                                        <span className="text-xs text-gray-500">
                                            (at least one required)
                                        </span>
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {persons.filter(
                                            (p) =>
                                                p.person_id !==
                                                Number(formData.author_id)
                                        ).length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No persons available. Add
                                                persons first.
                                            </p>
                                        ) : (
                                            persons
                                                .filter(
                                                    (p) =>
                                                        p.person_id !==
                                                            Number(
                                                                formData.author_id
                                                            ) &&
                                                        !selectedCoSupervisors.includes(
                                                            p.person_id
                                                        )
                                                )
                                                .map((person) => (
                                                    <label
                                                        key={person.person_id}
                                                        className="flex items-center gap-2 py-1"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedSupervisors.includes(
                                                                person.person_id
                                                            )}
                                                            onChange={(e) => {
                                                                if (
                                                                    e.target
                                                                        .checked
                                                                ) {
                                                                    setSelectedSupervisors(
                                                                        [
                                                                            ...selectedSupervisors,
                                                                            person.person_id,
                                                                        ]
                                                                    );
                                                                } else {
                                                                    setSelectedSupervisors(
                                                                        selectedSupervisors.filter(
                                                                            (
                                                                                id
                                                                            ) =>
                                                                                id !==
                                                                                person.person_id
                                                                        )
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-gray-700">
                                                            {person.name}{" "}
                                                            {person.surname}
                                                        </span>
                                                    </label>
                                                ))
                                        )}
                                    </div>
                                    {selectedSupervisors.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedSupervisors.length}{" "}
                                            supervisor(s) selected
                                        </p>
                                    )}
                                    {selectedSupervisors.length === 0 && (
                                        <p className="text-xs text-red-500 mt-1">
                                            Please select at least one
                                            supervisor
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClassName}>
                                        Co-Supervisor(s){" "}
                                        <span className="text-xs text-gray-500">
                                            (optional)
                                        </span>
                                    </label>
                                    <div className="mt-1 border border-gray-300 rounded-md p-2 max-h-32 overflow-y-auto">
                                        {persons.filter(
                                            (p) =>
                                                p.person_id !==
                                                    Number(
                                                        formData.author_id
                                                    ) &&
                                                !selectedSupervisors.includes(
                                                    p.person_id
                                                )
                                        ).length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No additional persons available.
                                            </p>
                                        ) : (
                                            persons
                                                .filter(
                                                    (p) =>
                                                        p.person_id !==
                                                            Number(
                                                                formData.author_id
                                                            ) &&
                                                        !selectedSupervisors.includes(
                                                            p.person_id
                                                        )
                                                )
                                                .map((person) => (
                                                    <label
                                                        key={person.person_id}
                                                        className="flex items-center gap-2 py-1"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedCoSupervisors.includes(
                                                                person.person_id
                                                            )}
                                                            onChange={(e) => {
                                                                if (
                                                                    e.target
                                                                        .checked
                                                                ) {
                                                                    setSelectedCoSupervisors(
                                                                        [
                                                                            ...selectedCoSupervisors,
                                                                            person.person_id,
                                                                        ]
                                                                    );
                                                                } else {
                                                                    setSelectedCoSupervisors(
                                                                        selectedCoSupervisors.filter(
                                                                            (
                                                                                id
                                                                            ) =>
                                                                                id !==
                                                                                person.person_id
                                                                        )
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-gray-700">
                                                            {person.name}{" "}
                                                            {person.surname}
                                                        </span>
                                                    </label>
                                                ))
                                        )}
                                    </div>
                                    {selectedCoSupervisors.length > 0 && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {selectedCoSupervisors.length}{" "}
                                            co-supervisor(s) selected
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 pt-4">
                            <button
                                type="submit"
                                disabled={
                                    submitting ||
                                    (activeTab === "thesis" &&
                                        selectedSupervisors.length === 0)
                                }
                                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {submitting && (
                                    <Loader2
                                        className="animate-spin"
                                        size={18}
                                    />
                                )}
                                {submitting ? "Updating..." : "Update"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditForm(false);
                                    setEditingItem(null);
                                    setFormData({});
                                    setKeywordInput("");
                                    setSelectedTopics([]);
                                    setSelectedSupervisors([]);
                                    setSelectedCoSupervisors([]);
                                }}
                                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    const renderThesisDetailModal = () => {
        if (!showThesisDetail || !thesisDetail) return null;

        const supervisors =
            thesisDetail.supervisors?.filter((s) => s.role === "SUPERVISOR") ||
            [];
        const coSupervisors =
            thesisDetail.supervisors?.filter(
                (s) => s.role === "CO_SUPERVISOR"
            ) || [];

        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold text-gray-900">
                            Thesis Details
                        </h3>
                        <button
                            onClick={() => {
                                setShowThesisDetail(false);
                                setThesisDetail(null);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    {loadingDetail ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2
                                className="animate-spin text-blue-600"
                                size={40}
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Thesis No
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.thesis_no}
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Year
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.year}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Title
                                </label>
                                <p className="text-gray-900">
                                    {thesisDetail.title}
                                </p>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Abstract
                                </label>
                                <p className="text-gray-900 whitespace-pre-wrap">
                                    {thesisDetail.abstract ||
                                        "No abstract available"}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Author
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.author_name}{" "}
                                        {thesisDetail.author_surname}
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Type
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.type}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        University
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.university_name}
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Institute
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.institute_name}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Language
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.language_name}
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">
                                        Number of Pages
                                    </label>
                                    <p className="text-gray-900">
                                        {thesisDetail.num_pages || "N/A"}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Submission Date
                                </label>
                                <p className="text-gray-900">
                                    {thesisDetail.submission_date
                                        ? new Date(
                                              thesisDetail.submission_date
                                          ).toLocaleDateString()
                                        : "N/A"}
                                </p>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Supervisor(s)
                                </label>
                                {supervisors.length > 0 ? (
                                    <ul className="list-disc list-inside text-gray-900">
                                        {supervisors.map((s) => (
                                            <li key={s.person_id}>
                                                {s.name} {s.surname}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-gray-500">
                                        No supervisors
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Co-Supervisor(s)
                                </label>
                                {coSupervisors.length > 0 ? (
                                    <ul className="list-disc list-inside text-gray-900">
                                        {coSupervisors.map((s) => (
                                            <li key={s.person_id}>
                                                {s.name} {s.surname}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-gray-500">
                                        No co-supervisors
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Keywords
                                </label>
                                {thesisDetail.keywords &&
                                thesisDetail.keywords.length > 0 ? (
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {thesisDetail.keywords.map((kw) => (
                                            <span
                                                key={kw.keyword_id}
                                                className="bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded"
                                            >
                                                {kw.keyword_text}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-gray-500">No keywords</p>
                                )}
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-500">
                                    Topics
                                </label>
                                {thesisDetail.topics &&
                                thesisDetail.topics.length > 0 ? (
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {thesisDetail.topics.map((topic) => (
                                            <span
                                                key={topic.subject_topic_id}
                                                className="bg-green-100 text-green-800 text-sm px-2 py-1 rounded"
                                            >
                                                {topic.topic_name}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-gray-500">No topics</p>
                                )}
                            </div>

                            <div className="pt-4">
                                <button
                                    onClick={() => {
                                        setShowThesisDetail(false);
                                        setThesisDetail(null);
                                    }}
                                    className="w-full bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <main className="flex flex-col min-h-screen bg-zinc-50 font-sans dark:bg-gray-200">
            <div className="flex justify-center w-full py-12">
                <h1 className="text-2xl text-center font-bold dark:text-pink-400">
                    Maltepe University <br /> Thesis Management System
                </h1>
            </div>

            {/* Tab Navigation */}
            <div className="flex justify-center flex-row gap-4 items-center flex-wrap px-4">
                {options.map((option) => (
                    <div
                        key={option}
                        onClick={() => {
                            setActiveTab(option);
                            setShowAddForm(false);
                            setFormData({});
                            setToast(null);
                        }}
                        className={`items-center p-4 rounded-lg shadow-md hover:shadow-lg transition-all cursor-pointer ${
                            activeTab === option
                                ? "bg-blue-600 text-white"
                                : "bg-white text-gray-800 dark:text-pink-600"
                        }`}
                    >
                        <div className="font-medium">
                            {option.charAt(0).toUpperCase() + option.slice(1)}
                        </div>
                    </div>
                ))}
            </div>

            {activeTab && (
                <div className="mt-8 mx-auto w-full max-w-6xl px-4 pb-8">
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center flex-wrap gap-4">
                            <h2 className="text-xl font-semibold text-gray-800">
                                {activeTab.charAt(0).toUpperCase() +
                                    activeTab.slice(1)}{" "}
                                List
                            </h2>
                            <div className="flex items-center gap-4 flex-wrap">
                                {activeTab === "thesis" && (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            value={thesisSearchNo}
                                            onChange={(e) =>
                                                setThesisSearchNo(
                                                    e.target.value
                                                )
                                            }
                                            placeholder="Enter thesis no..."
                                            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 w-40 dark:text-gray-700"
                                        />
                                        <button
                                            onClick={searchThesisByNo}
                                            disabled={searchingThesis}
                                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                                        >
                                            {searchingThesis ? (
                                                <Loader2
                                                    className="animate-spin"
                                                    size={18}
                                                />
                                            ) : (
                                                <Search size={18} />
                                            )}
                                            Search
                                        </button>
                                    </div>
                                )}
                                <button
                                    onClick={() => setShowAddForm(true)}
                                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                                >
                                    <Plus size={18} />
                                    Add New
                                </button>
                            </div>
                        </div>
                        {loading && (
                            <div className="flex items-center justify-center py-12">
                                <Loader2
                                    className="animate-spin text-blue-600"
                                    size={40}
                                />
                            </div>
                        )}
                        {!loading && (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        {renderTableHeaders()}
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {data.length > 0 ? (
                                            renderTableRows()
                                        ) : (
                                            <tr>
                                                <td
                                                    colSpan={10}
                                                    className="px-4 py-8 text-center text-gray-500"
                                                >
                                                    No data available. Click
                                                    &quot;Add New&quot; to
                                                    create an entry.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {renderAddForm()}
            {renderEditForm()}
            {renderThesisDetailModal()}

            {/* Toast Notification */}
            {toast && toast.show && (
                <div
                    className={`fixed bottom-4 right-4 z-50 max-w-md w-full animate-slide-up`}
                >
                    <div
                        className={`rounded-lg shadow-lg p-4 flex items-start gap-3 ${
                            toast.type === "success"
                                ? "bg-green-50 border border-green-200"
                                : "bg-red-50 border border-red-200"
                        }`}
                    >
                        {toast.type === "success" ? (
                            <CheckCircle
                                className="text-green-500 flex-shrink-0 mt-0.5"
                                size={20}
                            />
                        ) : (
                            <AlertCircle
                                className="text-red-500 flex-shrink-0 mt-0.5"
                                size={20}
                            />
                        )}
                        <div className="flex-1">
                            <h4
                                className={`font-semibold text-sm ${
                                    toast.type === "success"
                                        ? "text-green-800"
                                        : "text-red-800"
                                }`}
                            >
                                {toast.title}
                            </h4>
                            <p
                                className={`text-sm mt-1 ${
                                    toast.type === "success"
                                        ? "text-green-700"
                                        : "text-red-700"
                                }`}
                            >
                                {toast.message}
                            </p>
                        </div>
                        <button
                            onClick={() => setToast(null)}
                            className={`flex-shrink-0 ${
                                toast.type === "success"
                                    ? "text-green-500 hover:text-green-700"
                                    : "text-red-500 hover:text-red-700"
                            }`}
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}
        </main>
    );
}
