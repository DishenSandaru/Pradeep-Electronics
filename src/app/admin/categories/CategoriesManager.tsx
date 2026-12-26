
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;

      setCategories((data ?? []) as Category[]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return categories;

    return categories.filter((category) =>
      [category.name, category.description ?? ""].some((value) =>
        value.toLowerCase().includes(query)
      )
    );
  }, [categories, search]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setSortOrder("0");
  }

  function startEditing(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description ?? "");
    setSortOrder(String(category.sort_order));

    setErrorMessage("");
    setSuccessMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const cleanName = name.trim();
      const numericSortOrder = Number(sortOrder);

      if (!cleanName) {
        throw new Error("Please enter a category name.");
      }

      if (
        !Number.isInteger(numericSortOrder) ||
        numericSortOrder < 0
      ) {
        throw new Error("Sort order must be a positive whole number.");
      }

      const supabase = createClient();

      const categoryData = {
        name: cleanName,
        description: description.trim() || null,
        sort_order: numericSortOrder,
      };

      const wasEditing = Boolean(editingId);

      if (editingId) {
        const { error } = await supabase
          .from("categories")
          .update(categoryData)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const slugBase = makeSlug(cleanName) || "category";
        const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;

        const { error } = await supabase
          .from("categories")
          .insert({
            ...categoryData,
            slug,
          });

        if (error) throw error;
      }

      resetForm();
      await loadCategories();

      setSuccessMessage(
        wasEditing
          ? "Category updated successfully."
          : "Category added successfully."
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category: Category) {
    const action = category.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} "${category.name}"?`)) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setSuccessMessage(
      category.is_active
        ? "Category deactivated."
        : "Category activated."
    );

    await loadCategories();
  }

  const activeCount = categories.filter((item) => item.is_active).length;
  const inactiveCount = categories.length - activeCount;

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8">
          <a
            href="/admin"
            className="text-sm text-[#D5A84B] hover:underline"
          >
            ← Back to Dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">
            Categories Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Organize your products into store categories.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Total Categories</p>
            <p className="mt-2 text-3xl font-bold text-[#D5A84B]">
              {categories.length}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Active Categories</p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10233B] p-5">
            <p className="text-sm text-gray-400">Inactive Categories</p>
            <p className="mt-2 text-3xl font-bold text-gray-400">
              {inactiveCount}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-5 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {successMessage}
          </div>
        )}

        <section className="mb-9 rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <h2 className="mb-6 text-xl font-semibold">
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <form onSubmit={handleSave} className="space-y-5">

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Category Name *
                </label>

                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Example: Mobile Accessories"
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Display Order
                </label>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
                />
              </div>

            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Description
              </label>

              <textarea
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe this category..."
                className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 outline-none focus:border-[#D5A84B]"
              />
            </div>

            <div className="flex flex-wrap gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#D5A84B] px-6 py-3 font-semibold text-[#071426] hover:bg-[#E6BD68] disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Category"
                    : "Add Category"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-white/20 px-6 py-3 text-sm hover:border-white/50"
                >
                  Cancel
                </button>
              )}

            </div>

          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10233B] p-5 sm:p-7">

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold">All Categories</h2>
              <p className="mt-1 text-xs text-gray-400">
                Manage your store categories.
              </p>
            </div>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-lg border border-white/10 bg-[#071426] px-4 py-3 text-sm outline-none focus:border-[#D5A84B] sm:max-w-xs"
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-400">
              Loading categories...
            </p>
          ) : filteredCategories.length === 0 ? (
            <p className="py-10 text-center text-gray-400">
              No categories found.
            </p>
          ) : (
            <div className="space-y-3">

              {filteredCategories.map((category) => (
                <div
                  key={category.id}
                  className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#071426] p-4 sm:flex-row sm:items-center sm:justify-between"
                >

                  <div>
                    <h3 className="font-semibold">{category.name}</h3>

                    <p className="mt-1 text-xs text-gray-400">
                      {category.description || "No description"}
                    </p>

                    <p className="mt-2 text-xs text-gray-500">
                      Display order: {category.sort_order}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-semibold ${
                        category.is_active
                          ? "bg-green-500/10 text-green-300"
                          : "bg-gray-500/15 text-gray-400"
                      }`}
                    >
                      {category.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">

                    <button
                      type="button"
                      onClick={() => startEditing(category)}
                      className="rounded-lg border border-white/15 px-4 py-2 text-xs hover:border-[#D5A84B] hover:text-[#D5A84B]"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleStatus(category)}
                      className="rounded-lg border border-white/15 px-4 py-2 text-xs hover:border-red-400 hover:text-red-300"
                    >
                      {category.is_active ? "Deactivate" : "Activate"}
                    </button>

                  </div>

                </div>
              ))}

            </div>
          )}

        </section>

      </div>
    </main>
  );
}
