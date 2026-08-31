import "react";

declare module "react" {
  interface ImgHTMLAttributes<T> {
    /**
     * Lowercase form of the fetch-priority attribute. React 18 passes unknown
     * lowercase attributes straight to the DOM; the camelCase `fetchPriority`
     * prop declared by @types/react 19 only works on the React 19 runtime.
     * Remove this augmentation when react/react-dom are upgraded to 19.
     */
    fetchpriority?: "high" | "low" | "auto";
  }
}
