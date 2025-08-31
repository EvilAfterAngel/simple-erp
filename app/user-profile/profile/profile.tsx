'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Edit, Save, User, Mail, Shield, Users, Briefcase, MapPin } from 'lucide-react';
import {
  UserProfile,
  UserProfileUpdatePayload,
  userProfileUpdatePayloadSchema,
  UserPasswordChangePayload,
  userPasswordChangeSchema
} from '../types/userProfile';
import {
  getUserProfile,
  updateUserProfileDetails,
  updateUserProfileImage,
  deleteUserProfileImage,
  changeUserPassword
} from '../actions/userProfile';

const nullToEmptyString = (value: string | null | undefined): string => value ?? '';

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const detailsForm = useForm<UserProfileUpdatePayload>({
    resolver: zodResolver(userProfileUpdatePayloadSchema),
    defaultValues: { first_name: '', last_name: '' },
  });

  const passwordForm = useForm<UserPasswordChangePayload>({
    resolver: zodResolver(userPasswordChangeSchema),
    defaultValues: { old_password: '', new_password: '', confirm_password: '' },
  });

  const fetchProfileData = useCallback(async () => {
    setIsLoading(true);
    try {
      const userProfile = await getUserProfile();
      setProfile(userProfile);
      detailsForm.reset({
        first_name: userProfile.first_name || '',
        last_name: userProfile.last_name || '',
      });
    } catch (error) {
      toast.error('Failed to load profile data');
    } finally {
      setIsLoading(false);
    }
  }, [detailsForm]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

  const onDetailsSubmit: SubmitHandler<UserProfileUpdatePayload> = async (data) => {
    setIsUpdating(true);
    try {
      const updatedProfile = await updateUserProfileDetails(data);
      setProfile(updatedProfile);
      setIsEditing(false);
      toast.success('Profile details updated successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setIsUpdating(false);
    }
  };

  const onPasswordSubmit: SubmitHandler<UserPasswordChangePayload> = async (data) => {
    setIsChangingPassword(true);
    toast.info("Attempting to change password...");
    try {
      const result = await changeUserPassword(data);
      toast.success(result.message);
      passwordForm.reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setIsUploadingImage(true);
    try {
      const result = await updateUserProfileImage(file);
      setProfile(prev => prev ? { ...prev, profile: result } : null);
      toast.success('Profile image updated successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload image');
    } finally {
      setIsUploadingImage(false);
      e.target.value = ''; // Clear the input
    }
  };

  const handleDeleteImage = async () => {
    setIsUploadingImage(true);
    try {
      await deleteUserProfileImage();
      // Update profile state to reflect image removal
      setProfile(prev => prev ? {
        ...prev,
        profile: { ...prev.profile, image: null }
      } : null);
      toast.success('Profile image removed successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to remove image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const getAvatarFallback = () => {
    if (!profile) return 'U';
    const first = profile.first_name?.[0] || '';
    const last = profile.last_name?.[0] || '';
    return `${first}${last}`.toUpperCase() || 'U';
  };

  const toggleEditMode = () => {
    if (isEditing) {
      detailsForm.reset({
        first_name: profile?.first_name || '',
        last_name: profile?.last_name || '',
      });
      passwordForm.reset(); // Also reset password form when cancelling
    }
    setIsEditing(!isEditing);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="space-y-2 w-full">
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
          <CardFooter>
            <Skeleton className="h-10 w-32 ml-auto" />
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <Card className="border border-border bg-card">
        {/* --- Details Form --- */}
        <Form {...detailsForm}>
          <form onSubmit={detailsForm.handleSubmit(onDetailsSubmit)}>
            <CardHeader className="border-b border-border">
              <div className="flex flex-col items-center gap-4 md:flex-row">
                <Avatar className="h-24 w-24">
                  <AvatarImage
                    src={profile?.profile?.image || ''}
                    alt="Profile image"
                    style={{ objectFit: profile?.profile?.image ? 'contain' : 'cover' }}
                  />
                  <AvatarFallback className="bg-muted text-2xl">
                    {getAvatarFallback()}
                  </AvatarFallback>
                </Avatar>
                <div className="text-center md:text-left">
                  <CardTitle className="text-2xl font-bold">
                    {isEditing ? (
                      <div className="flex flex-col gap-2">
                        <FormField
                          control={detailsForm.control}
                          name="first_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  placeholder="First name"
                                  {...field}
                                  value={nullToEmptyString(field.value)}
                                  className="text-2xl font-bold h-10 p-2"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={detailsForm.control}
                          name="last_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  placeholder="Last name"
                                  {...field}
                                  value={nullToEmptyString(field.value)}
                                  className="text-2xl font-bold h-10 p-2"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    ) : (
                      `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User Profile'
                    )}
                  </CardTitle>
                  <CardDescription className="mt-2 flex items-center gap-1 text-base">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    {profile?.email || 'N/A'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="py-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Personal Information Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2 border-b pb-2 border-border">
                    <User className="h-5 w-5 text-primary" />
                    Personal Information
                  </h3>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Mail className="h-4 w-4" /> Email
                    </div>
                    <div className="font-medium">
                      {profile?.email || 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Briefcase className="h-4 w-4" /> Employee ID
                    </div>
                    <div className="font-medium">
                      {profile?.emp_id || 'N/A'}
                    </div>
                  </div>
                </div>

                {/* Branch and Department Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2 border-b pb-2 border-border">
                    <MapPin className="h-5 w-5 text-primary" /> Organization Details
                  </h3>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> Branch
                    </div>
                    <div className="font-medium">
                      {profile?.branch?.name || 'N/A'}
                    </div>
                    {profile?.branch?.address && (
                      <div className="text-xs text-muted-foreground ml-6">
                        {profile.branch.address}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <Users className="h-4 w-4" /> Department
                    </div>
                    <div className="font-medium">
                      {profile?.department?.department_name || 'N/A'}
                    </div>
                  </div>
                </div>
              </div>

              {/* --- Section for all editable content --- */}
              {isEditing && (
                <div className="mt-6 pt-6 border-t border-border space-y-8">
                  
                  {/* --- Profile Picture Management --- */}
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
                      <User className="h-5 w-5 text-primary" /> Profile Picture
                    </h3>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <Avatar className="h-20 w-20">
                        <AvatarImage
                          src={profile?.profile?.image || ''}
                          alt="Profile image"
                          style={{ objectFit: profile?.profile?.image ? 'contain' : 'cover' }}
                        />
                        <AvatarFallback className="text-xl">
                          {getAvatarFallback()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col gap-2 w-full max-w-sm">
                        <div className="flex gap-2">
                          <Button asChild variant="outline" disabled={isUploadingImage} size="sm" className="flex-1">
                            <label htmlFor="profile-image-upload" className="cursor-pointer">
                              {isUploadingImage ? 'Uploading...' : 'Upload Image'}
                              <Input
                                id="profile-image-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                                disabled={isUploadingImage}
                              />
                            </label>
                          </Button>
                          {profile?.profile?.image && (
                            <Button variant="destructive" onClick={handleDeleteImage} disabled={isUploadingImage} size="sm" className="flex-1">
                              {isUploadingImage ? 'Removing...' : 'Remove'}
                            </Button>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground text-center">
                          Supports JPG, PNG, GIF. Recommended size: 256x256px.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* --- Change Password Form --- */}
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
                      <Shield className="h-5 w-5 text-primary" /> Change Password
                    </h3>
                    <Form {...passwordForm}>
                      <div className="space-y-4 max-w-sm">
                        <FormField 
                          control={passwordForm.control} 
                          name="old_password" 
                          render={({ field }) => ( 
                            <FormItem> 
                              <FormLabel>Current Password</FormLabel> 
                              <FormControl> 
                                <Input type="password" placeholder="••••••••" {...field} /> 
                              </FormControl> 
                              <FormMessage /> 
                            </FormItem> 
                          )} 
                        />
                        <FormField 
                          control={passwordForm.control} 
                          name="new_password" 
                          render={({ field }) => ( 
                            <FormItem> 
                              <FormLabel>New Password</FormLabel> 
                              <FormControl> 
                                <Input type="password" placeholder="••••••••" {...field} /> 
                              </FormControl> 
                              <FormMessage /> 
                            </FormItem> 
                          )} 
                        />
                        <FormField 
                          control={passwordForm.control} 
                          name="confirm_password" 
                          render={({ field }) => ( 
                            <FormItem> 
                              <FormLabel>Confirm New Password</FormLabel> 
                              <FormControl> 
                                <Input type="password" placeholder="••••••••" {...field} /> 
                              </FormControl> 
                              <FormMessage /> 
                            </FormItem> 
                          )} 
                        />
                        <Button
                          type="button"
                          onClick={passwordForm.handleSubmit(onPasswordSubmit)}
                          disabled={isChangingPassword}
                        >
                          {isChangingPassword ? 'Updating...' : 'Update Password'}
                        </Button>
                      </div>
                    </Form>
                  </div>

                </div>
              )}
            </CardContent>

            <CardFooter className="border-t border-border bg-muted/50 py-4">
              <div className="flex w-full justify-end gap-2">
                {isEditing ? (
                  <>
                    <Button type="button" variant="outline" onClick={toggleEditMode}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isUpdating}
                      className="flex items-center gap-2"
                    >
                      <Save className="h-4 w-4" />
                      {isUpdating ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </>
                ) : (
                  <Button type="button" onClick={toggleEditMode} className="flex items-center gap-2">
                    <Edit className="h-4 w-4" />
                    Edit Profile
                  </Button>
                )}
              </div>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}