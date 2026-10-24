import { Search, Loader2 } from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Input } from "../../ui/input";
import { useUserStore, type SearchUser } from "@/store/useUserStore";
import { useConversationStore } from "@/store/useConversationStore";
import type { Conversation } from "@/schema/conversationSchema";

interface UserSearchProps {
  onAddConversation: (user: SearchUser) => void;
  onSelectGroup: (conversation: Conversation) => void;
}

export default function UserSearch({ onAddConversation, onSelectGroup }: UserSearchProps) {
  const { searchUser } = useUserStore();
  const { conversations } = useConversationStore();

  const [search, setSearch] = useState("");
  const [userResult, setUserResult] = useState<SearchUser | null>(null);
  const [groupResults, setGroupResults] = useState<Conversation[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const value = search.trim();
    if (!value) return;

    setLoading(true);
    setNotFound(false);
    setUserResult(null);
    setGroupResults([]);

    const matchingGroups = conversations.filter(
      (c) => c.isGroup && c.groupName?.toLowerCase().includes(value.toLowerCase())
    );
    setGroupResults(matchingGroups);

    const normalizedUsername = value.startsWith("@") ? value : `@${value}`;
    const result = await searchUser(normalizedUsername);

    if (result) {
      setUserResult(result);
    }

    if (!result && matchingGroups.length === 0) {
      setNotFound(true);
    }

    setLoading(false);
  };

  const handleSelectUser = () => {
    if (!userResult) return;
    onAddConversation(userResult);
    resetSearch();
  };

  const handleSelectGroup = (group: Conversation) => {
    onSelectGroup(group);
    resetSearch();
  };

  const resetSearch = () => {
    setSearch("");
    setUserResult(null);
    setGroupResults([]);
    setNotFound(false);
  };

  return (
    <div className="p-4">
      <form onSubmit={handleSearch}>
        <div className="group/search relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-all duration-200 group-focus-within/search:scale-125 group-focus-within/search:text-primary group-hover/search:scale-125 group-hover/search:text-primary" />

          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setUserResult(null);
              setGroupResults([]);
              setNotFound(false);
            }}
            placeholder="Search username or group"
            className="pl-9 transition-all duration-200 hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
            aria-label="Search username or group"
          />
        </div>
      </form>

      {loading && (
        <div className="mt-3 flex items-center justify-center p-3">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      )}

      {!loading && (userResult || groupResults.length > 0) && (
        <div className="mt-3 space-y-1">
          {groupResults.map((group) => (
            <button
              key={group.id}
              type="button"
              className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-primary/10"
              onClick={() => handleSelectGroup(group)}
            >
              <Avatar className="size-10">
                <AvatarImage src={group.profilePicture} alt={group.groupName} />
                <AvatarFallback>
                  {group.groupName?.slice(0, 2).toUpperCase() ?? "GC"}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{group.groupName}</p>
                <p className="truncate text-xs text-muted-foreground">{group.members?.length ?? 0} members</p>
              </div>
            </button>
          ))}

          {userResult && (
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-primary/10"
              onClick={handleSelectUser}
            >
              <Avatar className="size-10">
                <AvatarImage src={userResult.profilePicture} alt={userResult.username} />
                <AvatarFallback>
                  {userResult.username.replace("@", "").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{userResult.username}</p>
                {userResult.bio && (
                  <p className="truncate text-xs text-muted-foreground">{userResult.bio}</p>
                )}
              </div>
            </button>
          )}
        </div>
      )}

      {!loading && notFound && (
        <div className="mt-3 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          No matching user or group found.
        </div>
      )}
    </div>
  );
}