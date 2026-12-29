# FitLab | AI Virtual Try-On & Smart Size Recommendation

Try three sample garments using a webcam and inspect a rotating 3D preview. Pose tracking and segmentation run in the browser using the local assets in dist/vendor.

## Run the demo

With Python 3.10 or newer, run `python main.py` or double-click **Mula FitLab.bat** on Windows. Open the local address printed in the terminal if the browser does not open automatically. Allow camera access, stand in the centre of the frame and tap the torso to choose the wearer. Stop the server with Ctrl+C.

The launcher uses the Python standard library. No pip or npm installation is needed.

## How sizing works

The demo adds 6, 12 or 20 cm to chest circumference for a close, regular or loose fit. It selects the nearest garment circumference and favours the larger size on a tie. The 18 rows in dist/dataset/sizes.csv are illustrative. Replace them with verified garment measurements before relying on recommendations. The back view estimates fabric appearance.

See [Panduan Bahasa Melayu](GUIDE-MS.md) for controls and dataset details. Keep the bundled third-party notices with the runtime.

The Python launcher assembles the outfit model from three files in model-parts and checks its SHA-256 digest before serving the demo. Keep all three parts together.
