const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000', //If you are using port
        pathname: '/media/**', // Allow any path under /media/ (or your image directory)
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000', //If you are using port
        pathname: '/media/**',
      },
    ],
  },
};

module.exports = nextConfig;

//For a production environment, you would replace localhost with the actual hostname of your image server:
//const nextConfig = {
//  images: {
//    remotePatterns: [
//      {
//        protocol: 'https', // Assuming you use HTTPS in production
//        hostname: 'your-image-server.com',
//        pathname: '/images/**', // Specify the exact path of your images
//      },
//    ],
//  },
//};

//module.exports = nextConfig;