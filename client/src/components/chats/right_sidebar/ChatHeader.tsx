import { ArrowLeft, MoreVertical, LogOut, Camera, Pencil } from "lucide-react";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "../../ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";

import type { Conversation } from "@/schema/conversationSchema";
import { useMessageStore } from "@/store/useMessageStore";
import { useUserStore } from "@/store/useUserStore";
import { useConversationStore } from "@/store/useConversationStore";

interface ChatHeaderProps {
  conversation: Conversation;
  onBack: () => void;
}

export default function ChatHeader({ conversation, onBack, }: ChatHeaderProps) {
  const { clearChat } = useMessageStore();
  const { onlineUsers, blockUser, unblockUser, blockStatus, viewedProfile, fetchUserProfile, clearViewedProfile, user } = useUserStore();
  const { removeConversation, leaveGroup, updateGroup, addMembers, removeMember, conversations } = useConversationStore();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  const isOnline = !conversation.isGroup && onlineUsers.includes(conversation.otherUserId);

  const status = blockStatus[conversation.otherUserId];
  const iBlockedThem = status?.iBlockedThem ?? false;

  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [editName, setEditName] = useState(conversation.groupName ?? "");
  const [editDescription, setEditDescription] = useState(conversation.groupDescription ?? "");
  const [editPictureFile, setEditPictureFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState(conversation.profilePicture ?? "");
  const [savingGroup, setSavingGroup] = useState(false);
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const [selectedNewIds, setSelectedNewIds] = useState<string[]>([]);

  const isAdmin = conversation.groupAdminId === user?._id;

  const groupFileInputRef = useRef<HTMLInputElement>(null);

  const handleGroupPictureChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be under 5MB");
      return;
    }
    setEditPictureFile(file);
    setEditPreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveGroup = async () => {
    if (!user) return;
    setSavingGroup(true);
    const success = await updateGroup(conversation.id, user._id, {
      groupName: editName,
      groupDescription: editDescription,
      groupPictureFile: editPictureFile,
    });
    setSavingGroup(false);
    if (success) {
      setIsEditingGroup(false);
      setEditPictureFile(null);
    }
  };

  const handleClearChat = async () => {
    await clearChat(conversation.id);
    setSheetOpen(false);
  };

  const handleRemoveConversation = async () => {
    const success = await removeConversation(conversation.id);
    setSheetOpen(false);
    if (success) onBack();
  };

  const handleLeaveGroup = async () => {
    const success = await leaveGroup(conversation.id);
    setSheetOpen(false);
    if (success) onBack();
  };

  const handleToggleBlock = async () => {
    if (iBlockedThem) {
      await unblockUser(conversation.otherUserId);
    } else {
      await blockUser(conversation.otherUserId);
    }
    setSheetOpen(false);
  };

  const handleViewProfile = async () => {
    if (!conversation.isGroup) {
      await fetchUserProfile(conversation.otherUserId);
    }
    setSheetOpen(false);
    setProfileDialogOpen(true);
  };

  const handleCloseProfileDialog = (open: boolean) => {
    setProfileDialogOpen(open);
    if (!open) clearViewedProfile();
  };

  const availableContacts = conversations
    .filter((c) => !c.isGroup && c.otherUserId)
    .map((c) => ({ id: c.otherUserId, nickname: c.nickname, profilePicture: c.profilePicture }))
    .filter((contact) => !conversation.members?.some((m) => m.id === contact.id));

  const toggleNewMember = (id: string) => {
    setSelectedNewIds((current) =>
      current.includes(id) ? current.filter((m) => m !== id) : [...current, id]
    );
  };

  const handleAddMembers = async () => {
    if (!user || selectedNewIds.length === 0) return;
    const success = await addMembers(conversation.id, selectedNewIds, user._id);
    if (success) {
      setSelectedNewIds([]);
      setAddMembersOpen(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!user) return;
    await removeMember(conversation.id, memberId, user._id);
  };

  return (
    <header className="flex h-[72px] shrink-0 items-center border-b border-border px-4">
      <button
        type="button"
        onClick={onBack}
        className="mr-3 rounded-md p-2 transition-colors hover:bg-muted md:hidden"
        aria-label="Back to conversations"
      >
        <ArrowLeft className="size-5" />
      </button>

      <button
        type="button"
        onClick={handleViewProfile}
        className="group relative"
        aria-label="View profile"
      >
        <Avatar className="size-10 ring-2 ring-transparent transition-all duration-200 group-hover:scale-110 group-hover:ring-primary/30">
          <AvatarImage src={conversation.profilePicture} alt={conversation.nickname} />
          <AvatarFallback>
            {conversation.nickname.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        {isOnline && (
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-green-500" />
        )}
      </button>

      <div className="ml-3 min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{conversation.nickname}</p>
        <p className="truncate text-xs text-muted-foreground">
          {conversation.isGroup
            ? `${conversation.members?.length ?? 0} members`
            : isOnline ? "Online" : conversation.username}
        </p>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger className="rounded-md p-2 transition-colors hover:bg-primary/10 hover:text-primary">
          <MoreVertical className="size-5" />
        </SheetTrigger>

        <SheetContent side="right" className="w-[300px] sm:!max-w-[300px]">
          <SheetHeader>
            <SheetTitle>Conversation</SheetTitle>
            <SheetDescription>
              Manage your conversation with {conversation.nickname}.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={handleViewProfile}
              className="w-full rounded-lg px-4 py-3 text-left text-sm transition-colors hover:bg-primary/10"
            >
              View Profile
            </button>

            <button
              type="button"
              onClick={handleClearChat}
              className="w-full rounded-lg px-4 py-3 text-left text-sm transition-colors hover:bg-primary/10"
            >
              Clear Chat
            </button>

            {conversation.isGroup ? (
              <button
                type="button"
                onClick={handleLeaveGroup}
                className="flex w-full items-center gap-2 rounded-lg px-4 py-3 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
              >
                <LogOut className="size-4" />
                Exit Group
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleRemoveConversation}
                  className="w-full rounded-lg px-4 py-3 text-left text-sm transition-colors hover:bg-primary/10"
                >
                  Remove Conversation
                </button>

                <button
                  type="button"
                  onClick={handleToggleBlock}
                  className="w-full rounded-lg px-4 py-3 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
                >
                  {iBlockedThem ? "Unblock User" : "Block User"}
                </button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={profileDialogOpen} onOpenChange={handleCloseProfileDialog}>
        <DialogContent className="max-w-sm border-2 border-primary/30 bg-background shadow-xl shadow-primary/10">
          <DialogHeader>
            <DialogTitle className="sr-only">Profile</DialogTitle>
          </DialogHeader>

          {conversation.isGroup ? (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="relative">
                <Avatar className="size-28 border-4 border-primary/30 shadow-md shadow-primary/10 transition-transform duration-200 hover:scale-[1.03]">
                  <AvatarImage
                    src={isEditingGroup ? editPreviewUrl : conversation.profilePicture}
                    alt={conversation.groupName}
                  />
                  <AvatarFallback className="text-3xl">
                    {conversation.groupName?.slice(0, 2).toUpperCase() ?? "GC"}
                  </AvatarFallback>
                </Avatar>

                {isEditingGroup && (
                  <>
                    <input
                      ref={groupFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleGroupPictureChange}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="absolute bottom-0 right-0 rounded-full"
                      onClick={() => groupFileInputRef.current?.click()}
                    >
                      <Camera className="size-4" />
                    </Button>
                  </>
                )}
              </div>

              {isEditingGroup ? (
                <div className="mt-4 w-full space-y-3">
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Group name"
                    className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                  />
                  <Textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Group description"
                    maxLength={160}
                    className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                  />
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setIsEditingGroup(false)}>
                      Cancel
                    </Button>
                    <Button type="button" className="flex-1" onClick={handleSaveGroup} disabled={savingGroup}>
                      {savingGroup ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-4 flex items-center gap-2">
                    <h2 className="text-xl font-semibold">{conversation.groupName}</h2>
                    <button
                      type="button"
                      onClick={() => setIsEditingGroup(true)}
                      aria-label="Edit group"
                      className="text-muted-foreground transition-colors hover:text-primary"
                    >
                      <Pencil className="size-4" />
                    </button>
                  </div>

                  {conversation.groupDescription && (
                    <p className="mt-2 text-sm text-muted-foreground">{conversation.groupDescription}</p>
                  )}
                </>
              )}

              <div className="mt-6 w-full text-left">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {conversation.members?.length ?? 0} Members
                  </p>
                  <button
                    type="button"
                    onClick={() => setAddMembersOpen(true)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    + Add
                  </button>
                </div>

                <div className="max-h-48 space-y-1 overflow-y-auto">
                  {conversation.members?.map((member) => (
                    <div key={member.id} className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-primary/5">
                      <Avatar className="size-8">
                        <AvatarImage src={member.profilePicture} alt={member.username} />
                        <AvatarFallback>
                          {member.username.replace("@", "").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>

                      <span className="min-w-0 flex-1 truncate text-sm">{member.username}</span>

                      {member.id === conversation.groupAdminId ? (
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                          Admin
                        </span>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          aria-label={`Remove ${member.username}`}
                          className="shrink-0 text-xs text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            viewedProfile && (
              <div className="flex flex-col items-center py-4 text-center">
                <Avatar className="size-28 border-4 border-primary/30 shadow-md shadow-primary/10 transition-transform duration-200 hover:scale-[1.03]">
                  <AvatarImage src={viewedProfile.profilePicture} alt={viewedProfile.username} />
                  <AvatarFallback className="text-3xl">
                    {viewedProfile.username.replace("@", "").slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <h2 className="mt-4 text-xl font-semibold">
                  {viewedProfile.username.replace("@", "")}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {viewedProfile.username}
                </p>

                <p className="mt-4 text-sm text-foreground">
                  {viewedProfile.bio || "No bio added yet."}
                </p>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>

      {/* ADD MEMBERS DIALOG — was missing entirely */}
      <Dialog open={addMembersOpen} onOpenChange={setAddMembersOpen}>
        <DialogContent className="max-w-sm border-primary/20">
          <DialogHeader>
            <DialogTitle>Add Members</DialogTitle>
          </DialogHeader>

          <div className="max-h-64 space-y-1 overflow-y-auto">
            {availableContacts.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No new contacts to add.</p>
            ) : (
              availableContacts.map((contact) => {
                const isSelected = selectedNewIds.includes(contact.id);
                return (
                  <label
                    key={contact.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${isSelected ? "bg-primary/10" : "hover:bg-primary/5"
                      }`}
                  >
                    <Checkbox checked={isSelected} onCheckedChange={() => toggleNewMember(contact.id)} />
                    <Avatar className="size-8">
                      <AvatarImage src={contact.profilePicture} alt={contact.nickname} />
                      <AvatarFallback>{contact.nickname.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{contact.nickname}</span>
                  </label>
                );
              })
            )}
          </div>

          <Button
            type="button"
            className="w-full"
            disabled={selectedNewIds.length === 0}
            onClick={handleAddMembers}
          >
            Add Selected
          </Button>
        </DialogContent>
      </Dialog>
    </header>
  );
}