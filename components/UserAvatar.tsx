import Image from "next/image";

interface UserAvatarProps {
  avatarUrl: string | null;
  altText: string;
}

const UserAvatar: React.FC<UserAvatarProps> = ({ avatarUrl, altText }) => {
  return (
    <div className="w-24 h-24 rounded-full overflow-hidden">
      {avatarUrl ? (
        <Image
          src={avatarUrl}
          alt={altText}
          width={96}
          height={96}
          className="object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
          <span className="text-gray-500">No Image</span>
        </div>
      )}
    </div>
  );
};

export default UserAvatar;