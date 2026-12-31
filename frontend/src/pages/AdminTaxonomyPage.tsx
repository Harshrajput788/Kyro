import { useMemo, useState } from "react";
import { useCategories } from "@/hooks/queries/useCategories";
import { useTags } from "@/hooks/queries/useTags";
import { useManageCategory } from "@/hooks/mutations/useManageCategory";
import { useManageTag } from "@/hooks/mutations/useManageTag";
import { X } from "lucide-react";

type Tab = "categories" | "tags";

export default function AdminTaxonomyPage() {
    const [activeTab, setActiveTab] = useState<Tab>("categories");
    const [categoryName, setCategoryName] = useState("");
    const [tagName, setTagName] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
    const [editingCategoryName, setEditingCategoryName] = useState("");
    const [categorySearch, setCategorySearch] = useState("");
    const [tagSearch, setTagSearch] = useState("");

    const categoriesQuery = useCategories();
    const tagsQuery = useTags();

    const {
        createCategory,
        updateCategory,
        deleteCategory,
    } = useManageCategory();

    const {
        createTag,
        deleteTag,
    } = useManageTag();

    const categories = useMemo(
        () =>
            (categoriesQuery.data ?? []).filter((category) =>
                category.name.toLowerCase().includes(categorySearch.toLowerCase())
            ),
        [categoriesQuery.data, categorySearch]
    );

    const tags = useMemo(
        () =>
            (tagsQuery.data ?? []).filter((tag) =>
                tag.name.toLowerCase().includes(tagSearch.toLowerCase())
            ),
        [tagsQuery.data, tagSearch]
    );

    const handleCreateCategory = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const name = categoryName.trim();
        if (!name) return;

        createCategory.mutate(name, {
            onSuccess: () => setCategoryName(""),
        });
    };

    const handleUpdateCategory = (id: number) => {
        const name = editingCategoryName.trim();
        if (!name) return;

        updateCategory.mutate(
            { id, name },
            {
                onSuccess: () => {
                    setEditingCategoryId(null);
                    setEditingCategoryName("");
                },
            }
        );
    };

    const handleDeleteCategory = (id: number, name: string) => {
        if (!window.confirm(`Delete category "${name}"?`)) return;
        deleteCategory.mutate(id);
    };

    const handleCreateTag = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const name = tagName.trim();
        if (!name) return;

        createTag.mutate(name, {
            onSuccess: () => setTagName(""),
        });
    };

    const handleDeleteTag = (id: number, name: string) => {
        if (!window.confirm(`Delete tag "${name}"?`)) return;
        deleteTag.mutate(id);
    };

    const isLoading =
        activeTab === "categories"
            ? categoriesQuery.isLoading
            : tagsQuery.isLoading;

    return (
        <main className="min-h-screen bg-background text-foreground">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <header className="border-b-2 border-foreground pb-8">
                    <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
                        Administration
                    </p>

                    <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-6xl">
                        Content taxonomy
                    </h1>

                    <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                        Manage the categories and tags used to organise your blogs.
                    </p>
                </header>

                <div className="mt-8 flex gap-3 border-b">
                    <button
                        type="button"
                        onClick={() => setActiveTab("categories")}
                        className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                            activeTab === "categories"
                                ? "border-primary text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        Categories ({categoriesQuery.data?.length ?? 0})
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("tags")}
                        className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                            activeTab === "tags"
                                ? "border-primary text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        Tags ({tagsQuery.data?.length ?? 0})
                    </button>
                </div>

                {activeTab === "categories" && (
                    <section className="pt-8">
                        <div className="mb-6">
                            <h2 className="font-serif text-2xl">Categories</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Create, rename, search and remove blog categories.
                            </p>
                        </div>

                        <form
                            onSubmit={handleCreateCategory}
                            className="mb-8 flex flex-col gap-3 sm:flex-row"
                        >
                            <input
                                value={categoryName}
                                onChange={(event) => setCategoryName(event.target.value)}
                                placeholder="Enter category name"
                                maxLength={50}
                                className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />

                            <button
                                type="submit"
                                disabled={!categoryName.trim() || createCategory.isPending}
                                className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {createCategory.isPending ? "Adding..." : "Add category"}
                            </button>
                        </form>

                        <input
                            value={categorySearch}
                            onChange={(event) => setCategorySearch(event.target.value)}
                            placeholder="Search categories..."
                            className="mb-5 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-sm"
                        />

                        {categoriesQuery.isError && (
                            <p className="py-4 text-sm text-destructive">
                                Failed to load categories. Please try again.
                            </p>
                        )}

                        {isLoading ? (
                            <p className="py-8 text-sm text-muted-foreground">
                                Loading categories...
                            </p>
                        ) : categories.length === 0 ? (
                            <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                                No categories found.
                            </p>
                        ) : (
                            <div className="divide-y rounded-md border">
                                {categories.map((category) => (
                                    <div
                                        key={category.id}
                                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        {editingCategoryId === category.id ? (
                                            <input
                                                value={editingCategoryName}
                                                onChange={(event) =>
                                                    setEditingCategoryName(event.target.value)
                                                }
                                                maxLength={50}
                                                className="min-h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            />
                                        ) : (
                                            <div>
                                                <p className="font-medium">{category.name}</p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {category.slug}
                                                </p>
                                            </div>
                                        )}

                                        <div className="flex flex-wrap gap-2">
                                            {editingCategoryId === category.id ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            !editingCategoryName.trim() ||
                                                            updateCategory.isPending
                                                        }
                                                        onClick={() =>
                                                            handleUpdateCategory(category.id)
                                                        }
                                                        className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
                                                    >
                                                        Save
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingCategoryId(null);
                                                            setEditingCategoryName("");
                                                        }}
                                                        className="rounded-md border px-3 py-2 text-sm"
                                                    >
                                                        Cancel
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCategoryId(category.id);
                                                        setEditingCategoryName(category.name);
                                                    }}
                                                    className="rounded-md border px-3 py-2 text-sm hover:bg-muted"
                                                >
                                                    Edit
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                disabled={
                                                    deleteCategory.isPending ||
                                                    editingCategoryId === category.id
                                                }
                                                onClick={() =>
                                                    handleDeleteCategory(
                                                        category.id,
                                                        category.name
                                                    )
                                                }
                                                className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 disabled:opacity-50"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {createCategory.isError ||
                        updateCategory.isError ||
                        deleteCategory.isError ? (
                            <p className="mt-4 text-sm text-destructive">
                                Category operation failed. Check the category name and whether
                                blogs are still using this category.
                            </p>
                        ) : null}
                    </section>
                )}

                {activeTab === "tags" && (
                    <section className="pt-8">
                        <div className="mb-6">
                            <h2 className="font-serif text-2xl">Tags</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Create, search and remove tags used by your blogs.
                            </p>
                        </div>

                        <form
                            onSubmit={handleCreateTag}
                            className="mb-8 flex flex-col gap-3 sm:flex-row"
                        >
                            <input
                                value={tagName}
                                onChange={(event) => setTagName(event.target.value)}
                                placeholder="Enter tag name"
                                maxLength={30}
                                className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />

                            <button
                                type="submit"
                                disabled={!tagName.trim() || createTag.isPending}
                                className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {createTag.isPending ? "Adding..." : "Add tag"}
                            </button>
                        </form>

                        <input
                            value={tagSearch}
                            onChange={(event) => setTagSearch(event.target.value)}
                            placeholder="Search tags..."
                            className="mb-5 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-sm"
                        />

                        {tagsQuery.isError && (
                            <p className="py-4 text-sm text-destructive">
                                Failed to load tags. Please try again.
                            </p>
                        )}

                        {isLoading ? (
                            <p className="py-8 text-sm text-muted-foreground">
                                Loading tags...
                            </p>
                        ) : tags.length === 0 ? (
                            <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                                No tags found.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-3">
                                {tags.map((tag) => (
                                    <div
                                        key={tag.id}
                                        className="flex items-center gap-3 rounded-md border bg-card px-3 py-2"
                                    >
                                        <span className="text-sm font-medium">
                                            {tag.name}
                                        </span>

                                        <button
                                            type="button"
                                            disabled={deleteTag.isPending}
                                            onClick={() =>
                                                handleDeleteTag(tag.id, tag.name)
                                            }
                                            aria-label={`Delete ${tag.name}`}
                                            className="text-xs hover:underline disabled:opacity-50"
                                        >
                                            <X />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {createTag.isError || deleteTag.isError ? (
                            <p className="mt-4 text-sm text-destructive">
                                Tag operation failed. Check the tag name and try again.
                            </p>
                        ) : null}
                    </section>
                )}
            </div>
        </main>
    );
}