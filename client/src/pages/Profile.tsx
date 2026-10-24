import { Camera, Pencil } from "lucide-react";
import { useRef, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useUserStore } from "@/store/useUserStore";

export default function Profile() {
  const { user, updateProfile, loading } = useUserStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(user?.bio || "");
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(user?.profilePicture || "");

  const initials = user?.username
    ? user.username.replace("@", "").slice(0, 2).toUpperCase()
    : "??";

  const handlePictureChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be under 5MB");
      return;
    }

    setProfilePictureFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    const success = await updateProfile({ bio, profilePictureFile });
    if (success) {
      setIsEditing(false);
      setProfilePictureFile(null);
    }
  };

  const handleCancel = () => {
    setBio(user?.bio || "");
    setPreviewUrl(user?.profilePicture || "");
    setProfilePictureFile(null);
    setIsEditing(false);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
          <p className="mt-2 text-muted-foreground">Manage your profile information.</p>
        </div>

        {/* Profile Card */}
        <Card className="border-primary/20 shadow-lg shadow-primary/5">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              {/* Profile Picture */}
              <div className="group/avatar relative">
                <Avatar className="size-28 ring-4 ring-primary/10 transition-all duration-200 group-hover/avatar:scale-105 group-hover/avatar:ring-primary/30">
                  <AvatarImage src={previewUrl} alt={user?.username} />
                  <AvatarFallback className="text-3xl">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                {isEditing && (
                  <>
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
                      className="absolute bottom-0 right-0 rounded-full shadow-sm ring-2 ring-transparent transition-all hover:scale-110 hover:ring-primary/30"
                      aria-label="Change profile picture"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera />
                    </Button>
                  </>
                )}
              </div>

              {/* Username */}
              <h2 className="mt-4 text-xl font-semibold">{user?.username}</h2>

              <p className="mt-1 text-sm text-muted-foreground">{bio || "No bio added yet."}</p>

              <Button
                type="button"
                variant="outline"
                className="group mt-5 ring-2 ring-transparent transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary hover:ring-primary/20"
                onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
              >
                <Pencil className="transition-transform group-hover:scale-125" />
                {isEditing ? "Cancel Editing" : "Edit Profile"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card className="mt-6 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>
              Your account details.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Gmail */}
            <div className="space-y-2">
              <Label htmlFor="profile-email">Gmail</Label>
              <Input
                id="profile-email"
                value={user?.email || ""}
                disabled
              />
              <p className="text-xs text-muted-foreground">
                Your Gmail cannot be changed.
              </p>
            </div>

            <Separator />

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="profile-username">Username</Label>
              <Input
                id="profile-username"
                value={user?.username || ""}
                disabled
              />
              <p className="text-xs text-muted-foreground">
                Other users can find you using your username.
              </p>
            </div>

            <Separator />

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="profile-bio">Bio</Label>

              {isEditing ? (
                <Textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  placeholder="Tell people a little about yourself..."
                  maxLength={160}
                  className="transition-all hover:border-primary/40 focus-visible:border-primary/60 focus-visible:ring-primary/20"
                />
              ) : (
                <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
                  {bio || "No bio added yet."}
                </p>
              )}

              {isEditing && (
                <p className="text-xs text-muted-foreground">
                  {bio.length}/160 characters.
                </p>
              )}
            </div>

            {/* Save */}
            {isEditing && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className="shadow-sm transition-all hover:shadow-md active:scale-95"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}