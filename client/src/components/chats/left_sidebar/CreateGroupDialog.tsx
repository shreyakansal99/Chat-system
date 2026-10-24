import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle,} from "../../ui/dialog";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Button } from "../../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Checkbox } from "../../ui/checkbox";

import { useUserStore } from "@/store/useUserStore";
import { useConversationStore } from "@/store/useConversationStore";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateGroupDialog({ open, onOpenChange}: CreateGroupDialogProps) {
  const { user } = useUserStore();
  const { conversations, createGroup } = useConversationStore();

  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupPictureFile, setGroupPictureFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const contacts = conversations
    .filter((c) => !c.isGroup && c.otherUserId)
    .map((c) => ({
      id: c.otherUserId,
      nickname: c.nickname,
      profilePicture: c.profilePicture,
    }));

  const toggleMember = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((m) => m !== id) : [...current, id]
    );
  };

  const handlePictureChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be under 5MB");
      return;
    }

    setGroupPictureFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setGroupName("");
    setGroupDescription("");
    setGroupPictureFile(null);
    setPreviewUrl("");
    setSelectedIds([]);
  };

  const handleCreate = async () => {
    if (!user || !groupName.trim() || selectedIds.length === 0) return;

    setLoading(true);
    const group = await createGroup(
      groupName.trim(),
      selectedIds,
      user._id,
      groupDescription.trim(),
      groupPictureFile
    );
    setLoading(false);

    if (group) {
      resetForm();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Create Group</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <Avatar className="size-20 ring-2 ring-primary/20">
                <AvatarImage src={previewUrl} alt="Group picture" />
                <AvatarFallback>
                  {groupName ? groupName.slice(0, 2).toUpperCase() : "GC"}
                </AvatarFallback>
              </Avatar>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePictureChange}
              />

              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute bottom-0 right-0 size-7 rounded-full"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Add group picture"
              >
                <Camera className="size-3.5" />
              </Button>
            </div>
          </div>

          <Input
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
            placeholder="Group name"
            className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
          />

          <Textarea
            value={groupDescription}
            onChange={(event) => setGroupDescription(event.target.value)}
            placeholder="Group description (optional)"
            maxLength={160}
            className="min-h-16 transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
          />

          <div className="max-h-56 space-y-1 overflow-y-auto">
            {contacts.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Start some conversations first to add people to a group.
              </p>
            ) : (
              contacts.map((contact) => {
                const isSelected = selectedIds.includes(contact.id);

                return (
                  <label
                    key={contact.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                      isSelected ? "bg-primary/10" : "hover:bg-primary/5"
                    }`}
                  >
                    <Checkbox checked={isSelected} onCheckedChange={() => toggleMember(contact.id)}/>

                    <Avatar className="size-8 ring-2 ring-transparent transition-all">
                      <AvatarImage src={contact.profilePicture} alt={contact.nickname} />
                      <AvatarFallback>
                        {contact.nickname.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <span className={`text-sm ${isSelected ? "font-medium text-primary" : ""}`}>
                      {contact.nickname}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          <Button
            type="button"
            className="w-full"
            disabled={!groupName.trim() || selectedIds.length === 0 || loading}
            onClick={handleCreate}
          >
            {loading ? "Creating..." : "Create Group"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}