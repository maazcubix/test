import axios from "axios";
import { ImageThemeSelection } from "../enums/imageThemeSelection.enum";


function getImageGenerationUrlParamsAndHeaders(
  imagePrompt: string,
  imageTheme: ImageThemeSelection,
  isImageFetching: boolean = false,
  apiKeys: {
    UNSPLASH_ACCESS_KEY?: string;
    PEXELS_API_KEY?: string;
    PIXABAY_API_KEY?: string;
  }
) {
  if (imageTheme == ImageThemeSelection.UNSPLASH) {
    console.log('imageTheme=====>', imageTheme);
    return {
      url: 'https://api.unsplash.com/search/photos',
      params: {
        page: 1,
        per_page: isImageFetching ? 12 : 1,
        query: imagePrompt,
      },
      headers: {
        Authorization: `Client-ID ${apiKeys.UNSPLASH_ACCESS_KEY}`,
      },
    };
  }

  if (imageTheme == ImageThemeSelection.PEXELS) {
    return {
      url: 'https://api.pexels.com/v1/search',
      params: {
        page: 1,
        per_page: isImageFetching ? 12 : 1,
        query: imagePrompt,
      },
      headers: {
        Authorization: `${apiKeys.PEXELS_API_KEY}`,
      },
    };
  }

  if (imageTheme == ImageThemeSelection.PIXABAY) {
    return {
      url: 'https://pixabay.com/api',
      params: {
        key: `${apiKeys.PIXABAY_API_KEY}`,
        q: imagePrompt,
        image_type: 'photo',
        page: 1,
        per_page: isImageFetching ? 12 : 3,
        // Request minimum dimensions close to our target
        min_width: 1200,
        min_height: 800,
      },
      headers: {},
    };
  }
}

  

function fetchImagesResponse(
    data: any,
    imageTheme: ImageThemeSelection,
  ): { url: string; thumbnail: string }[] {
    if (imageTheme === ImageThemeSelection.UNSPLASH) {
      const results = data?.results
        ?.map((res) => {
          const imageUrl = `${res.urls.raw}&w=645&fit=max`;
          console.log(`UNSPLASH - Fetching image: ${res.id}, Original: ${res.width}x${res.height}, Target: 645px width (auto height), URL: ${imageUrl}`);
          return {
            // Use raw URL with 645px width and auto height
            url: imageUrl,
            thumbnail: res.urls.thumb,
          };
        })
        .filter((img) => img.url && img.thumbnail) ?? [];
      
      console.log(`UNSPLASH - Fetched ${results.length} images with 645px width (auto height)`);
      return results;
    } else if (imageTheme === ImageThemeSelection.PEXELS) {
      const results = data?.photos
        ? data.photos
            .map((p) => {
              console.log(`PEXELS - Fetching image: ${p.id}, Original: ${p.width}x${p.height}, Using medium size (~645px width), URL: ${p.src.medium}`);
              return {
                // Use medium size which is around 645px width
                url: p.src.medium,
                thumbnail: p.src.tiny,
              };
            })
            .filter((img) => img.url && img.thumbnail)
        : [];
      
      console.log(`PEXELS - Fetched ${results.length} images with medium size (~645px width)`);
      return results;
    } else if (imageTheme === ImageThemeSelection.PIXABAY) {
      const results = data?.hits
        ? data.hits
            .map((h) => {
              // Use webformatURL which is typically 640px width, closest to 645px
              const selectedUrl = h.webformatURL;
              const sizeInfo = `webformatURL (${h.webformatWidth}x${h.webformatHeight})`;
            //   console.log(`PIXABAY - Fetching image: ${h.id}, Original: ${h.imageWidth}x${h.imageHeight}, Using: ${sizeInfo}, URL: ${selectedUrl}`);
              return {
                // Use webformatURL for ~640px width
                url: selectedUrl,
                thumbnail: h.previewURL,
              };
            })
            .filter((img) => img.url && img.thumbnail)
        : [];

      console.log(`PIXABAY - Fetched ${results.length} images with webformat size (~640px width)`);
      return results;
    }
    return [];
  }

export default async function getImageUrlFromPrompt(
  imagePrompt: string,
  imageTheme: ImageThemeSelection,
  isImageFetching: boolean = false,
  apiKeys: {
    UNSPLASH_ACCESS_KEY?: string;
    PEXELS_API_KEY?: string;
    PIXABAY_API_KEY?: string;
  }
) {
  try {
    const { url, params, headers } =
      getImageGenerationUrlParamsAndHeaders(
        imagePrompt,
        imageTheme,
        isImageFetching,
        apiKeys
      );

    // api to search image in unsplash
    const response = await axios.get(url, {
      params: params,
      headers: headers,
    });

    let imageUrl;
    let resizeImageUrl;

   
      // multiple images mode
      imageUrl = fetchImagesResponse(response.data, imageTheme);


    return { imageUrl, resizeImageUrl };
  } catch (error) {
    console.log('error getting image from unsplash :', error?.message);
    return null;
  }
}