import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image"

import { Button } from "@/components/ui/button";

import {
    Bold,
    Italic,
    Strikethrough,
    Heading1,
    Heading2,
    List,
    ListOrdered,
    Quote,
    Undo,
    Redo
} from "lucide-react"

interface BlogEditorPage {
    content: string,
    onChange: (content: string) => void;
}

export default function BlogEditor({ content, onChange }: BlogEditorPage) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            Link.configure({
                openOnClick: false,
                autolink: true,
                defaultProtocol: "https"
            }),
            Image
        ],
        content,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: "min-h-[400px] p-4 outline-none prose prose-sm sm:prose-base max-w-none dark:prose-invert"
            }
        }
    })

    if (!editor) return null;

    return (
        <div className="overflow-hidden rounded-lg border">

            <div className="flex flex-wrap gap-1 border-b bg-muted/40 p-2">

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("bold") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <Bold className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("italic") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <Italic className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("strike") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                    <Strikethrough className="size-4" />
                </Button>

                <div className="mx-1 w-px bg-border" />

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("heading", { level: 1 }) ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                >
                    <Heading1 className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("heading", { level: 2 }) ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                >
                    <Heading2 className="size-4" />
                </Button>

                <div className="mx-1 w-px bg-border" />

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("bulletList") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                >
                    <List className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("orderedList") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                >
                    <ListOrdered className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant={editor.isActive("blockquote") ? "secondary" : "ghost"}
                    onClick={() => editor.chain().focus().toggleBlockquote().run()}
                >
                    <Quote className="size-4" />
                </Button>

                <div className="mx-1 w-px bg-border" />

                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={!editor.can().undo()}
                    onClick={() => editor.chain().focus().undo().run()}
                >
                    <Undo className="size-4" />
                </Button>

                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={!editor.can().redo()}
                    onClick={() => editor.chain().focus().redo().run()}
                >
                    <Redo className="size-4" />
                </Button>

            </div>

            <EditorContent editor={editor} />

        </div>
    )
}